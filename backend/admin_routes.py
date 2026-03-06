from fastapi import APIRouter, HTTPException, Depends, UploadFile, File
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
import jwt
import pandas as pd
import io
from typing import List, Optional
from pydantic import BaseModel
from database import db
import os

JWT_SECRET = os.getenv('JWT_SECRET', 'jamb-cbt-secret-key-2026')
JWT_ALGORITHM = 'HS256'
security = HTTPBearer()

admin_router = APIRouter(prefix="/api/admin", tags=["Admin"])

# Models
class SubjectCreate(BaseModel):
    name: str
    code: str

class TopicCreate(BaseModel):
    subject_id: int
    name: str

class ExamCreate(BaseModel):
    title: str
    subject_id: int
    duration_minutes: int
    total_questions: int

class QuestionCreate(BaseModel):
    exam_id: int
    topic_id: Optional[int] = None
    question_number: int
    content: str
    option_a: str
    option_b: str
    option_c: str
    option_d: str
    correct_option: str

class UserRoleUpdate(BaseModel):
    user_id: int
    role: str

# Admin Authentication Middleware
async def get_admin_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get('user_id')
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
        
        user = await db.execute_one(
            "SELECT id, email, role FROM users WHERE id = %s",
            (user_id,)
        )
        if not user or user['role'] != 'admin':
            raise HTTPException(status_code=403, detail="Admin access required")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

# ============ ANALYTICS ============
@admin_router.get("/analytics/overview")
async def get_analytics_overview(admin: dict = Depends(get_admin_user)):
    total_users = await db.execute_one("SELECT COUNT(*) as count FROM users")
    total_exams = await db.execute_one("SELECT COUNT(*) as count FROM exams")
    total_questions = await db.execute_one("SELECT COUNT(*) as count FROM questions")
    total_attempts = await db.execute_one("SELECT COUNT(*) as count FROM user_exam_attempts WHERE status='completed'")
    avg_score = await db.execute_one("SELECT AVG(score/total_questions*100) as avg FROM user_exam_attempts WHERE status='completed'")
    
    return {
        "total_users": total_users['count'] if total_users else 0,
        "total_exams": total_exams['count'] if total_exams else 0,
        "total_questions": total_questions['count'] if total_questions else 0,
        "total_attempts": total_attempts['count'] if total_attempts else 0,
        "average_score": round(avg_score['avg'] or 0, 2)
    }

@admin_router.get("/analytics/recent-activity")
async def get_recent_activity(admin: dict = Depends(get_admin_user)):
    recent_attempts = await db.execute_query(
        """SELECT ua.id, ua.score, ua.completed_at, u.full_name, e.title
           FROM user_exam_attempts ua
           JOIN users u ON ua.user_id = u.id
           JOIN exams e ON ua.exam_id = e.id
           WHERE ua.status = 'completed'
           ORDER BY ua.completed_at DESC LIMIT 20"""
    )
    return {"recent_attempts": recent_attempts}

# ============ SUBJECTS ============
@admin_router.get("/subjects")
async def get_all_subjects(admin: dict = Depends(get_admin_user)):
    subjects = await db.execute_query("SELECT * FROM subjects ORDER BY name")
    return {"subjects": subjects}

@admin_router.post("/subjects")
async def create_subject(data: SubjectCreate, admin: dict = Depends(get_admin_user)):
    try:
        subject_id = await db.execute_insert(
            "INSERT INTO subjects (name, code) VALUES (%s, %s)",
            (data.name, data.code)
        )
        return {"id": subject_id, "message": "Subject created"}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@admin_router.put("/subjects/{subject_id}")
async def update_subject(subject_id: int, data: SubjectCreate, admin: dict = Depends(get_admin_user)):
    await db.execute_insert(
        "UPDATE subjects SET name=%s, code=%s WHERE id=%s",
        (data.name, data.code, subject_id)
    )
    return {"message": "Subject updated"}

@admin_router.delete("/subjects/{subject_id}")
async def delete_subject(subject_id: int, admin: dict = Depends(get_admin_user)):
    await db.execute_insert("DELETE FROM subjects WHERE id=%s", (subject_id,))
    return {"message": "Subject deleted"}

# ============ TOPICS ============
@admin_router.get("/topics")
async def get_all_topics(subject_id: Optional[int] = None, admin: dict = Depends(get_admin_user)):
    if subject_id:
        topics = await db.execute_query(
            "SELECT t.*, s.name as subject_name FROM topics t JOIN subjects s ON t.subject_id=s.id WHERE t.subject_id=%s",
            (subject_id,)
        )
    else:
        topics = await db.execute_query(
            "SELECT t.*, s.name as subject_name FROM topics t JOIN subjects s ON t.subject_id=s.id ORDER BY s.name, t.name"
        )
    return {"topics": topics}

@admin_router.post("/topics")
async def create_topic(data: TopicCreate, admin: dict = Depends(get_admin_user)):
    topic_id = await db.execute_insert(
        "INSERT INTO topics (subject_id, name) VALUES (%s, %s)",
        (data.subject_id, data.name)
    )
    return {"id": topic_id, "message": "Topic created"}

@admin_router.put("/topics/{topic_id}")
async def update_topic(topic_id: int, data: TopicCreate, admin: dict = Depends(get_admin_user)):
    await db.execute_insert(
        "UPDATE topics SET subject_id=%s, name=%s WHERE id=%s",
        (data.subject_id, data.name, topic_id)
    )
    return {"message": "Topic updated"}

@admin_router.delete("/topics/{topic_id}")
async def delete_topic(topic_id: int, admin: dict = Depends(get_admin_user)):
    await db.execute_insert("DELETE FROM topics WHERE id=%s", (topic_id,))
    return {"message": "Topic deleted"}

# ============ EXAMS ============
@admin_router.get("/exams")
async def get_all_exams_admin(admin: dict = Depends(get_admin_user)):
    exams = await db.execute_query(
        """SELECT e.*, s.name as subject_name, s.code as subject_code,
           (SELECT COUNT(*) FROM questions WHERE exam_id=e.id) as question_count
           FROM exams e JOIN subjects s ON e.subject_id=s.id
           ORDER BY e.created_at DESC"""
    )
    return {"exams": exams}

@admin_router.post("/exams")
async def create_exam(data: ExamCreate, admin: dict = Depends(get_admin_user)):
    exam_id = await db.execute_insert(
        "INSERT INTO exams (title, subject_id, duration_minutes, total_questions) VALUES (%s, %s, %s, %s)",
        (data.title, data.subject_id, data.duration_minutes, data.total_questions)
    )
    return {"id": exam_id, "message": "Exam created"}

@admin_router.put("/exams/{exam_id}")
async def update_exam(exam_id: int, data: ExamCreate, admin: dict = Depends(get_admin_user)):
    await db.execute_insert(
        "UPDATE exams SET title=%s, subject_id=%s, duration_minutes=%s, total_questions=%s WHERE id=%s",
        (data.title, data.subject_id, data.duration_minutes, data.total_questions, exam_id)
    )
    return {"message": "Exam updated"}

@admin_router.delete("/exams/{exam_id}")
async def delete_exam(exam_id: int, admin: dict = Depends(get_admin_user)):
    await db.execute_insert("DELETE FROM exams WHERE id=%s", (exam_id,))
    return {"message": "Exam deleted"}

# ============ QUESTIONS BULK UPLOAD ============
@admin_router.post("/questions/bulk-upload")
async def bulk_upload_questions(file: UploadFile = File(...), admin: dict = Depends(get_admin_user)):
    try:
        contents = await file.read()
        
        # Support CSV and Excel
        if file.filename.endswith('.csv'):
            df = pd.read_csv(io.BytesIO(contents))
        elif file.filename.endswith(('.xlsx', '.xls')):
            df = pd.read_excel(io.BytesIO(contents))
        else:
            raise HTTPException(status_code=400, detail="Only CSV and Excel files are supported")
        
        # Validate required columns
        required_cols = ['exam_id', 'question_number', 'content', 'option_a', 'option_b', 'option_c', 'option_d', 'correct_option']
        missing = [col for col in required_cols if col not in df.columns]
        if missing:
            raise HTTPException(status_code=400, detail=f"Missing columns: {missing}")
        
        # Insert questions
        inserted = 0
        errors = []
        
        for idx, row in df.iterrows():
            try:
                topic_id = row.get('topic_id', None)
                if pd.isna(topic_id):
                    topic_id = None
                
                await db.execute_insert(
                    """INSERT INTO questions (exam_id, topic_id, question_number, content, option_a, option_b, option_c, option_d, correct_option)
                       VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)""",
                    (int(row['exam_id']), topic_id, int(row['question_number']), str(row['content']),
                     str(row['option_a']), str(row['option_b']), str(row['option_c']), str(row['option_d']),
                     str(row['correct_option']))
                )
                inserted += 1
            except Exception as e:
                errors.append(f"Row {idx+2}: {str(e)}")
        
        return {
            "message": "Bulk upload completed",
            "inserted": inserted,
            "errors": errors[:10]  # Return first 10 errors
        }
    
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@admin_router.get("/questions/template")
async def download_question_template(admin: dict = Depends(get_admin_user)):
    return {
        "columns": ["exam_id", "topic_id", "question_number", "content", "option_a", "option_b", "option_c", "option_d", "correct_option"],
        "example": {
            "exam_id": 1,
            "topic_id": 1,
            "question_number": 1,
            "content": "What is 2 + 2?",
            "option_a": "3",
            "option_b": "4",
            "option_c": "5",
            "option_d": "6",
            "correct_option": "B"
        }
    }

# ============ USER MANAGEMENT ============
@admin_router.get("/users")
async def get_all_users(admin: dict = Depends(get_admin_user)):
    users = await db.execute_query(
        """SELECT id, full_name, email, gender, role, created_at,
           (SELECT COUNT(*) FROM user_exam_attempts WHERE user_id=users.id AND status='completed') as attempts
           FROM users ORDER BY created_at DESC"""
    )
    return {"users": users}

@admin_router.put("/users/role")
async def update_user_role(data: UserRoleUpdate, admin: dict = Depends(get_admin_user)):
    await db.execute_insert(
        "UPDATE users SET role=%s WHERE id=%s",
        (data.role, data.user_id)
    )
    return {"message": "User role updated"}

@admin_router.delete("/users/{user_id}")
async def delete_user(user_id: int, admin: dict = Depends(get_admin_user)):
    await db.execute_insert("DELETE FROM users WHERE id=%s", (user_id,))
    return {"message": "User deleted"}
