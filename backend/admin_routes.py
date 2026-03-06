from fastapi import APIRouter, HTTPException, Depends, UploadFile, File
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
import jwt
import pandas as pd
import io
from typing import List, Optional
from pydantic import BaseModel
from database import db
from datetime import datetime, timezone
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
        
        user = await db.db.users.find_one({'id': user_id}, {'_id': 0})
        if not user or user.get('role') != 'admin':
            raise HTTPException(status_code=403, detail="Admin access required")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

# ============ ANALYTICS ============
@admin_router.get("/analytics/overview")
async def get_analytics_overview(admin: dict = Depends(get_admin_user)):
    total_users = await db.db.users.count_documents({})
    total_exams = await db.db.exams.count_documents({})
    total_questions = await db.db.questions.count_documents({})
    total_attempts = await db.db.user_exam_attempts.count_documents({'status': 'completed'})
    
    # Average score
    pipeline = [
        {'$match': {'status': 'completed'}},
        {'$group': {
            '_id': None,
            'avg_percentage': {
                '$avg': {
                    '$multiply': [
                        {'$divide': ['$score', '$total_questions']},
                        100
                    ]
                }
            }
        }}
    ]
    avg_result = await db.db.user_exam_attempts.aggregate(pipeline).to_list(1)
    avg_score = avg_result[0]['avg_percentage'] if avg_result else 0
    
    return {
        "total_users": total_users,
        "total_exams": total_exams,
        "total_questions": total_questions,
        "total_attempts": total_attempts,
        "average_score": round(avg_score, 2)
    }

@admin_router.get("/analytics/recent-activity")
async def get_recent_activity(admin: dict = Depends(get_admin_user)):
    recent_attempts = await db.db.user_exam_attempts.find(
        {'status': 'completed'},
        {'_id': 0}
    ).sort('completed_at', -1).limit(20).to_list(20)
    
    # Get user and exam details
    for attempt in recent_attempts:
        user = await db.db.users.find_one({'id': attempt['user_id']}, {'_id': 0})
        exam = await db.db.exams.find_one({'id': attempt['exam_id']}, {'_id': 0})
        if user:
            attempt['full_name'] = user['full_name']
        if exam:
            attempt['title'] = exam['title']
    
    return {"recent_attempts": recent_attempts}

# ============ SUBJECTS ============
@admin_router.get("/subjects")
async def get_all_subjects(admin: dict = Depends(get_admin_user)):
    subjects = await db.db.subjects.find({}, {'_id': 0}).sort('name', 1).to_list(100)
    return {"subjects": subjects}

@admin_router.post("/subjects")
async def create_subject(data: SubjectCreate, admin: dict = Depends(get_admin_user)):
    try:
        # Check if code already exists
        existing = await db.db.subjects.find_one({'code': data.code})
        if existing:
            raise HTTPException(status_code=400, detail="Subject code already exists")
        
        subject_id = await db.get_next_sequence('subjects')
        subject_doc = {
            'id': subject_id,
            'name': data.name,
            'code': data.code,
            'created_at': datetime.now(timezone.utc)
        }
        await db.db.subjects.insert_one(subject_doc)
        return {"id": subject_id, "message": "Subject created"}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@admin_router.put("/subjects/{subject_id}")
async def update_subject(subject_id: int, data: SubjectCreate, admin: dict = Depends(get_admin_user)):
    await db.db.subjects.update_one(
        {'id': subject_id},
        {'$set': {'name': data.name, 'code': data.code}}
    )
    return {"message": "Subject updated"}

@admin_router.delete("/subjects/{subject_id}")
async def delete_subject(subject_id: int, admin: dict = Depends(get_admin_user)):
    await db.db.subjects.delete_one({'id': subject_id})
    return {"message": "Subject deleted"}

# ============ TOPICS ============
@admin_router.get("/topics")
async def get_all_topics(subject_id: Optional[int] = None, admin: dict = Depends(get_admin_user)):
    query = {'subject_id': subject_id} if subject_id else {}
    topics = await db.db.topics.find(query, {'_id': 0}).to_list(1000)
    
    # Get subject names
    for topic in topics:
        subject = await db.db.subjects.find_one({'id': topic['subject_id']}, {'_id': 0})
        if subject:
            topic['subject_name'] = subject['name']
    
    return {"topics": topics}

@admin_router.post("/topics")
async def create_topic(data: TopicCreate, admin: dict = Depends(get_admin_user)):
    topic_id = await db.get_next_sequence('topics')
    topic_doc = {
        'id': topic_id,
        'subject_id': data.subject_id,
        'name': data.name,
        'created_at': datetime.now(timezone.utc)
    }
    await db.db.topics.insert_one(topic_doc)
    return {"id": topic_id, "message": "Topic created"}

@admin_router.put("/topics/{topic_id}")
async def update_topic(topic_id: int, data: TopicCreate, admin: dict = Depends(get_admin_user)):
    await db.db.topics.update_one(
        {'id': topic_id},
        {'$set': {'subject_id': data.subject_id, 'name': data.name}}
    )
    return {"message": "Topic updated"}

@admin_router.delete("/topics/{topic_id}")
async def delete_topic(topic_id: int, admin: dict = Depends(get_admin_user)):
    await db.db.topics.delete_one({'id': topic_id})
    return {"message": "Topic deleted"}

# ============ EXAMS ============
@admin_router.get("/exams")
async def get_all_exams_admin(admin: dict = Depends(get_admin_user)):
    exams = await db.db.exams.find({}, {'_id': 0}).sort('created_at', -1).to_list(1000)
    
    for exam in exams:
        # Get subject name
        subject = await db.db.subjects.find_one({'id': exam['subject_id']}, {'_id': 0})
        if subject:
            exam['subject_name'] = subject['name']
            exam['subject_code'] = subject['code']
        
        # Count questions
        question_count = await db.db.questions.count_documents({'exam_id': exam['id']})
        exam['question_count'] = question_count
    
    return {"exams": exams}

@admin_router.post("/exams")
async def create_exam(data: ExamCreate, admin: dict = Depends(get_admin_user)):
    exam_id = await db.get_next_sequence('exams')
    exam_doc = {
        'id': exam_id,
        'title': data.title,
        'subject_id': data.subject_id,
        'duration_minutes': data.duration_minutes,
        'total_questions': data.total_questions,
        'created_at': datetime.now(timezone.utc)
    }
    await db.db.exams.insert_one(exam_doc)
    return {"id": exam_id, "message": "Exam created"}

@admin_router.put("/exams/{exam_id}")
async def update_exam(exam_id: int, data: ExamCreate, admin: dict = Depends(get_admin_user)):
    await db.db.exams.update_one(
        {'id': exam_id},
        {'$set': {
            'title': data.title,
            'subject_id': data.subject_id,
            'duration_minutes': data.duration_minutes,
            'total_questions': data.total_questions
        }}
    )
    return {"message": "Exam updated"}

@admin_router.delete("/exams/{exam_id}")
async def delete_exam(exam_id: int, admin: dict = Depends(get_admin_user)):
    await db.db.exams.delete_one({'id': exam_id})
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
                else:
                    topic_id = int(topic_id)
                
                question_id = await db.get_next_sequence('questions')
                question_doc = {
                    'id': question_id,
                    'exam_id': int(row['exam_id']),
                    'topic_id': topic_id,
                    'question_number': int(row['question_number']),
                    'content': str(row['content']),
                    'option_a': str(row['option_a']),
                    'option_b': str(row['option_b']),
                    'option_c': str(row['option_c']),
                    'option_d': str(row['option_d']),
                    'correct_option': str(row['correct_option']),
                    'created_at': datetime.now(timezone.utc)
                }
                await db.db.questions.insert_one(question_doc)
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
    users = await db.db.users.find({}, {'_id': 0, 'password_hash': 0}).sort('created_at', -1).to_list(1000)
    
    # Get attempt count for each user
    for user in users:
        attempts = await db.db.user_exam_attempts.count_documents({
            'user_id': user['id'],
            'status': 'completed'
        })
        user['attempts'] = attempts
    
    return {"users": users}

@admin_router.put("/users/role")
async def update_user_role(data: UserRoleUpdate, admin: dict = Depends(get_admin_user)):
    await db.db.users.update_one(
        {'id': data.user_id},
        {'$set': {'role': data.role}}
    )
    return {"message": "User role updated"}

@admin_router.delete("/users/{user_id}")
async def delete_user(user_id: int, admin: dict = Depends(get_admin_user)):
    await db.db.users.delete_one({'id': user_id})
    return {"message": "User deleted"}
