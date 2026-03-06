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
        
        user = await db.db.users.find_one({'id': user_id}, {'_id': 0})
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
    existing = await db.db.users.find_one({'email': data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create user
    user_id = await db.get_next_sequence('users')
    hashed_pw = hash_password(data.password)
    
    user_doc = {
        'id': user_id,
        'full_name': data.full_name,
        'email': data.email,
        'password_hash': hashed_pw,
        'gender': data.gender,
        'role': 'student',
        'created_at': datetime.now(timezone.utc)
    }
    
    await db.db.users.insert_one(user_doc)
    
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
    user = await db.db.users.find_one({'email': data.email}, {'_id': 0})
    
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
            "role": user.get('role', 'student')
        }
    }

@api_router.get("/auth/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    return {"user": current_user}

@api_router.post("/contact")
async def contact_us(data: ContactRequest):
    contact_id = await db.get_next_sequence('contact_messages')
    contact_doc = {
        'id': contact_id,
        'full_name': data.full_name,
        'email': data.email,
        'message': data.message,
        'created_at': datetime.now(timezone.utc)
    }
    await db.db.contact_messages.insert_one(contact_doc)
    return {"message": "Message sent successfully"}

@api_router.get("/subjects")
async def get_subjects():
    subjects = await db.db.subjects.find({}, {'_id': 0}).sort('name', 1).to_list(100)
    return {"subjects": subjects}

@api_router.get("/exams")
async def get_exams(subject_id: Optional[int] = None):
    query = {'subject_id': subject_id} if subject_id else {}
    exams = await db.db.exams.find(query, {'_id': 0}).to_list(100)
    
    # Get subject names
    for exam in exams:
        subject = await db.db.subjects.find_one({'id': exam['subject_id']}, {'_id': 0})
        if subject:
            exam['subject_name'] = subject['name']
            exam['subject_code'] = subject['code']
    
    return {"exams": exams}

@api_router.post("/exam/start")
async def start_exam(data: ExamAttemptRequest, current_user: dict = Depends(get_current_user)):
    # Get exam details
    exam = await db.db.exams.find_one({'id': data.exam_id}, {'_id': 0})
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")
    
    # Create attempt
    attempt_id = await db.get_next_sequence('user_exam_attempts')
    attempt_doc = {
        'id': attempt_id,
        'user_id': current_user['id'],
        'exam_id': data.exam_id,
        'score': 0,
        'total_questions': exam['total_questions'],
        'status': 'in_progress',
        'started_at': datetime.now(timezone.utc),
        'completed_at': None
    }
    await db.db.user_exam_attempts.insert_one(attempt_doc)
    
    # Get questions
    questions = await db.db.questions.find(
        {'exam_id': data.exam_id},
        {'_id': 0, 'correct_option': 0}  # Don't send correct answer to client
    ).sort('question_number', 1).to_list(1000)
    
    return {
        "attempt_id": attempt_id,
        "exam_id": data.exam_id,
        "questions": questions
    }

@api_router.post("/exam/answer")
async def submit_answer(data: SubmitAnswerRequest, current_user: dict = Depends(get_current_user)):
    # Verify attempt belongs to user
    attempt = await db.db.user_exam_attempts.find_one({
        'id': data.attempt_id,
        'user_id': current_user['id']
    }, {'_id': 0})
    
    if not attempt:
        raise HTTPException(status_code=404, detail="Attempt not found")
    
    # Get correct answer
    question = await db.db.questions.find_one({'id': data.question_id}, {'_id': 0})
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")
    
    is_correct = question['correct_option'] == data.selected_option
    
    # Check if answer already exists
    existing = await db.db.user_answers.find_one({
        'attempt_id': data.attempt_id,
        'question_id': data.question_id
    })
    
    if existing:
        # Update existing answer
        await db.db.user_answers.update_one(
            {'id': existing['id']},
            {'$set': {
                'selected_option': data.selected_option,
                'is_correct': is_correct,
                'answered_at': datetime.now(timezone.utc)
            }}
        )
    else:
        # Insert new answer
        answer_id = await db.get_next_sequence('user_answers')
        answer_doc = {
            'id': answer_id,
            'attempt_id': data.attempt_id,
            'question_id': data.question_id,
            'selected_option': data.selected_option,
            'is_correct': is_correct,
            'answered_at': datetime.now(timezone.utc)
        }
        await db.db.user_answers.insert_one(answer_doc)
    
    return {"success": True, "is_correct": is_correct}

@api_router.post("/exam/complete")
async def complete_exam(data: CompleteExamRequest, current_user: dict = Depends(get_current_user)):
    # Verify attempt
    attempt = await db.db.user_exam_attempts.find_one({
        'id': data.attempt_id,
        'user_id': current_user['id']
    }, {'_id': 0})
    
    if not attempt:
        raise HTTPException(status_code=404, detail="Attempt not found")
    
    # Calculate score
    correct_count = await db.db.user_answers.count_documents({
        'attempt_id': data.attempt_id,
        'is_correct': True
    })
    
    # Update attempt
    await db.db.user_exam_attempts.update_one(
        {'id': data.attempt_id},
        {'$set': {
            'score': correct_count,
            'status': 'completed',
            'completed_at': datetime.now(timezone.utc)
        }}
    )
    
    return {"score": correct_count, "status": "completed"}

@api_router.get("/dashboard/stats")
async def get_dashboard_stats(current_user: dict = Depends(get_current_user)):
    # Total attempts
    total_attempts = await db.db.user_exam_attempts.count_documents({
        'user_id': current_user['id'],
        'status': 'completed'
    })
    
    # Average score
    pipeline = [
        {'$match': {'user_id': current_user['id'], 'status': 'completed'}},
        {'$group': {
            '_id': None,
            'avg_score': {'$avg': '$score'},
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
    avg_score = avg_result[0]['avg_score'] if avg_result else 0
    avg_percentage = avg_result[0]['avg_percentage'] if avg_result else 0
    
    # Recent attempts
    recent = await db.db.user_exam_attempts.find({
        'user_id': current_user['id'],
        'status': 'completed'
    }, {'_id': 0}).sort('completed_at', -1).limit(5).to_list(5)
    
    # Get exam and subject names
    for attempt in recent:
        exam = await db.db.exams.find_one({'id': attempt['exam_id']}, {'_id': 0})
        if exam:
            attempt['exam_title'] = exam['title']
            subject = await db.db.subjects.find_one({'id': exam['subject_id']}, {'_id': 0})
            if subject:
                attempt['subject_name'] = subject['name']
    
    return {
        "total_attempts": total_attempts,
        "average_score": round(avg_score, 1),
        "average_percentage": round(avg_percentage, 1),
        "recent_attempts": recent
    }

@api_router.get("/stats/global")
async def get_global_stats():
    total_students = await db.db.users.count_documents({'role': 'student'})
    total_questions = await db.db.questions.count_documents({})
    
    return {
        "total_students": total_students,
        "total_questions": total_questions,
        "success_rate": 98
    }

@api_router.get("/exam/results/{attempt_id}")
async def get_exam_results(attempt_id: int, current_user: dict = Depends(get_current_user)):
    # Get attempt details
    attempt = await db.db.user_exam_attempts.find_one({
        'id': attempt_id,
        'user_id': current_user['id']
    }, {'_id': 0})
    
    if not attempt:
        raise HTTPException(status_code=404, detail="Attempt not found")
    
    # Get exam and subject info
    exam = await db.db.exams.find_one({'id': attempt['exam_id']}, {'_id': 0})
    if exam:
        attempt['title'] = exam['title']
        subject = await db.db.subjects.find_one({'id': exam['subject_id']}, {'_id': 0})
        if subject:
            attempt['subject_name'] = subject['name']
    
    # Get user answers with questions
    answers = await db.db.user_answers.find({'attempt_id': attempt_id}, {'_id': 0}).to_list(1000)
    
    # Add question details to each answer
    for answer in answers:
        question = await db.db.questions.find_one({'id': answer['question_id']}, {'_id': 0})
        if question:
            answer['content'] = question['content']
            answer['option_a'] = question['option_a']
            answer['option_b'] = question['option_b']
            answer['option_c'] = question['option_c']
            answer['option_d'] = question['option_d']
            answer['correct_option'] = question['correct_option']
    
    time_taken = None
    if attempt.get('started_at') and attempt.get('completed_at'):
        time_diff = attempt['completed_at'] - attempt['started_at']
        time_taken = int(time_diff.total_seconds() / 60)
    
    return {
        "attempt": attempt,
        "answers": answers,
        "time_taken_minutes": time_taken,
        "percentage": round((attempt['score'] / attempt['total_questions']) * 100, 1) if attempt['total_questions'] > 0 else 0
    }

# Import admin routes
from admin_routes import admin_router

app.include_router(api_router)
app.include_router(admin_router)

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
