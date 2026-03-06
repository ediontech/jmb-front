from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
import os
import logging
from pathlib import Path
from pydantic import BaseModel, EmailStr, Field
from typing import List, Optional
from datetime import datetime, timedelta, timezone
import jwt
import bcrypt
from database import db
from admin_routes import admin_router

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

app = FastAPI()
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

JWT_SECRET = os.getenv('JWT_SECRET', 'jamb-cbt-secret-key-2026')
JWT_ALGORITHM = 'HS256'
JWT_EXPIRATION_HOURS = 24

# Pydantic Models
class SignupRequest(BaseModel):
    full_name: str = Field(..., min_length=2)
    email: EmailStr
    password: str = Field(..., min_length=6)
    gender: str = Field(..., pattern='^(Male|Female)$')

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class AuthResponse(BaseModel):
    token: str
    user: dict

class ContactRequest(BaseModel):
    full_name: str = Field(..., min_length=2)
    email: EmailStr
    message: str = Field(..., min_length=10)

class ExamAttemptRequest(BaseModel):
    exam_id: int

class SubmitAnswerRequest(BaseModel):
    attempt_id: int
    question_id: int
    selected_option: str = Field(..., pattern='^[A-D]$')

class CompleteExamRequest(BaseModel):
    attempt_id: int

# Helper functions
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: int, email: str) -> str:
    payload = {
        'user_id': user_id,
        'email': email,
        'exp': datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get('user_id')
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
        
        user = await db.execute_one(
            "SELECT id, full_name, email, gender, role FROM users WHERE id = %s",
            (user_id,)
        )
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

# Routes
@api_router.get("/")
async def root():
    return {"message": "JAMB CBT Practice Platform API", "version": "1.0"}

@api_router.post("/auth/signup", response_model=AuthResponse)
async def signup(data: SignupRequest):
    # Check if user exists
    existing = await db.execute_one(
        "SELECT id FROM users WHERE email = %s",
        (data.email,)
    )
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create user
    hashed_pw = hash_password(data.password)
    user_id = await db.execute_insert(
        "INSERT INTO users (full_name, email, password_hash, gender) VALUES (%s, %s, %s, %s)",
        (data.full_name, data.email, hashed_pw, data.gender)
    )
    
    token = create_token(user_id, data.email)
    return {
        "token": token,
        "user": {
            "id": user_id,
            "full_name": data.full_name,
            "email": data.email,
            "gender": data.gender,
            "role": "student"
        }
    }

@api_router.post("/auth/login", response_model=AuthResponse)
async def login(data: LoginRequest):
    user = await db.execute_one(
        "SELECT id, full_name, email, password_hash, gender, role FROM users WHERE email = %s",
        (data.email,)
    )
    
    if not user or not verify_password(data.password, user['password_hash']):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    token = create_token(user['id'], user['email'])
    return {
        "token": token,
        "user": {
            "id": user['id'],
            "full_name": user['full_name'],
            "email": user['email'],
            "gender": user['gender'],
            "role": user['role']
        }
    }

@api_router.get("/auth/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    return {"user": current_user}

@api_router.post("/contact")
async def contact_us(data: ContactRequest):
    await db.execute_insert(
        "INSERT INTO contact_messages (full_name, email, message) VALUES (%s, %s, %s)",
        (data.full_name, data.email, data.message)
    )
    return {"message": "Message sent successfully"}

@api_router.get("/subjects")
async def get_subjects():
    subjects = await db.execute_query("SELECT id, name, code FROM subjects ORDER BY name")
    return {"subjects": subjects}

@api_router.get("/exams")
async def get_exams(subject_id: Optional[int] = None):
    if subject_id:
        exams = await db.execute_query(
            """SELECT e.id, e.title, e.duration_minutes, e.total_questions, 
               s.name as subject_name, s.code as subject_code
               FROM exams e 
               JOIN subjects s ON e.subject_id = s.id 
               WHERE e.subject_id = %s
               ORDER BY e.created_at DESC""",
            (subject_id,)
        )
    else:
        exams = await db.execute_query(
            """SELECT e.id, e.title, e.duration_minutes, e.total_questions,
               s.name as subject_name, s.code as subject_code
               FROM exams e 
               JOIN subjects s ON e.subject_id = s.id 
               ORDER BY e.created_at DESC"""
        )
    return {"exams": exams}

@api_router.post("/exam/start")
async def start_exam(data: ExamAttemptRequest, current_user: dict = Depends(get_current_user)):
    # Get exam details
    exam = await db.execute_one(
        "SELECT id, total_questions FROM exams WHERE id = %s",
        (data.exam_id,)
    )
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")
    
    # Create attempt
    attempt_id = await db.execute_insert(
        "INSERT INTO user_exam_attempts (user_id, exam_id, total_questions) VALUES (%s, %s, %s)",
        (current_user['id'], data.exam_id, exam['total_questions'])
    )
    
    # Get questions
    questions = await db.execute_query(
        """SELECT id, question_number, content, option_a, option_b, option_c, option_d 
           FROM questions WHERE exam_id = %s ORDER BY question_number""",
        (data.exam_id,)
    )
    
    return {
        "attempt_id": attempt_id,
        "exam_id": data.exam_id,
        "questions": questions
    }

@api_router.post("/exam/answer")
async def submit_answer(data: SubmitAnswerRequest, current_user: dict = Depends(get_current_user)):
    # Verify attempt belongs to user
    attempt = await db.execute_one(
        "SELECT id, user_id FROM user_exam_attempts WHERE id = %s AND user_id = %s",
        (data.attempt_id, current_user['id'])
    )
    if not attempt:
        raise HTTPException(status_code=404, detail="Attempt not found")
    
    # Get correct answer
    question = await db.execute_one(
        "SELECT correct_option FROM questions WHERE id = %s",
        (data.question_id,)
    )
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")
    
    is_correct = question['correct_option'] == data.selected_option
    
    # Check if answer already exists
    existing = await db.execute_one(
        "SELECT id FROM user_answers WHERE attempt_id = %s AND question_id = %s",
        (data.attempt_id, data.question_id)
    )
    
    if existing:
        # Update existing answer
        await db.execute_insert(
            "UPDATE user_answers SET selected_option = %s, is_correct = %s WHERE id = %s",
            (data.selected_option, is_correct, existing['id'])
        )
    else:
        # Insert new answer
        await db.execute_insert(
            "INSERT INTO user_answers (attempt_id, question_id, selected_option, is_correct) VALUES (%s, %s, %s, %s)",
            (data.attempt_id, data.question_id, data.selected_option, is_correct)
        )
    
    return {"success": True, "is_correct": is_correct}

@api_router.post("/exam/complete")
async def complete_exam(data: CompleteExamRequest, current_user: dict = Depends(get_current_user)):
    # Verify attempt
    attempt = await db.execute_one(
        "SELECT id, user_id, exam_id FROM user_exam_attempts WHERE id = %s AND user_id = %s",
        (data.attempt_id, current_user['id'])
    )
    if not attempt:
        raise HTTPException(status_code=404, detail="Attempt not found")
    
    # Calculate score
    correct_count = await db.execute_one(
        "SELECT COUNT(*) as count FROM user_answers WHERE attempt_id = %s AND is_correct = 1",
        (data.attempt_id,)
    )
    score = correct_count['count'] if correct_count else 0
    
    # Update attempt
    await db.execute_insert(
        "UPDATE user_exam_attempts SET score = %s, status = 'completed', completed_at = NOW() WHERE id = %s",
        (score, data.attempt_id)
    )
    
    return {"score": score, "status": "completed"}

@api_router.get("/dashboard/stats")
async def get_dashboard_stats(current_user: dict = Depends(get_current_user)):
    # Total attempts
    total_attempts = await db.execute_one(
        "SELECT COUNT(*) as count FROM user_exam_attempts WHERE user_id = %s AND status = 'completed'",
        (current_user['id'],)
    )
    
    # Average score
    avg_score = await db.execute_one(
        """SELECT AVG(score) as avg, AVG(score / total_questions * 100) as percentage 
           FROM user_exam_attempts WHERE user_id = %s AND status = 'completed'""",
        (current_user['id'],)
    )
    
    # Recent attempts
    recent = await db.execute_query(
        """SELECT ua.id, ua.score, ua.total_questions, ua.completed_at,
           e.title as exam_title, s.name as subject_name
           FROM user_exam_attempts ua
           JOIN exams e ON ua.exam_id = e.id
           JOIN subjects s ON e.subject_id = s.id
           WHERE ua.user_id = %s AND ua.status = 'completed'
           ORDER BY ua.completed_at DESC LIMIT 5""",
        (current_user['id'],)
    )
    
    return {
        "total_attempts": total_attempts['count'] if total_attempts else 0,
        "average_score": round(avg_score['avg'] or 0, 1),
        "average_percentage": round(avg_score['percentage'] or 0, 1),
        "recent_attempts": recent
    }

@api_router.get("/stats/global")
async def get_global_stats():
    # Total students
    total_students = await db.execute_one(
        "SELECT COUNT(*) as count FROM users WHERE role = 'student'"
    )
    
    # Total questions
    total_questions = await db.execute_one(
        "SELECT COUNT(*) as count FROM questions"
    )
    
    return {
        "total_students": total_students['count'] if total_students else 0,
        "total_questions": total_questions['count'] if total_questions else 0,
        "success_rate": 98
    }

@api_router.get("/exam/results/{attempt_id}")
async def get_exam_results(attempt_id: int, current_user: dict = Depends(get_current_user)):
    # Get attempt details
    attempt = await db.execute_one(
        """SELECT ua.*, e.title, e.total_questions, s.name as subject_name
           FROM user_exam_attempts ua
           JOIN exams e ON ua.exam_id = e.id
           JOIN subjects s ON e.subject_id = s.id
           WHERE ua.id = %s AND ua.user_id = %s""",
        (attempt_id, current_user['id'])
    )
    
    if not attempt:
        raise HTTPException(status_code=404, detail="Attempt not found")
    
    # Get user answers with correct answers
    answers = await db.execute_query(
        """SELECT ua.*, q.content, q.option_a, q.option_b, q.option_c, q.option_d, q.correct_option
           FROM user_answers ua
           JOIN questions q ON ua.question_id = q.id
           WHERE ua.attempt_id = %s
           ORDER BY q.question_number""",
        (attempt_id,)
    )
    
    time_taken = None
    if attempt['started_at'] and attempt['completed_at']:
        time_taken = int((attempt['completed_at'] - attempt['started_at']).total_seconds() / 60)
    
    return {
        "attempt": attempt,
        "answers": answers,
        "time_taken_minutes": time_taken,
        "percentage": round((attempt['score'] / attempt['total_questions']) * 100, 1) if attempt['total_questions'] > 0 else 0
    }


app.include_router(api_router)
app.include_router(admin_router)  # Add admin routes

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("startup")
async def startup_event():
    await db.connect()
    logger.info("Application started successfully")

@app.on_event("shutdown")
async def shutdown_event():
    await db.close()
    logger.info("Application shutdown complete")
