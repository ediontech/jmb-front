import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
import os
from dotenv import load_dotenv
from pathlib import Path
import bcrypt

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

async def init_mongodb():
    """Initialize MongoDB with collections and sample data"""
    mongo_url = os.environ['MONGO_URL']
    client = AsyncIOMotorClient(mongo_url)
    db = client[os.environ['DB_NAME']]
    
    print("🔧 Initializing MongoDB...")
    
    # Initialize counters collection
    await db.counters.delete_many({})
    counters = ['users', 'subjects', 'topics', 'exams', 'questions', 'user_exam_attempts', 'user_answers', 'contact_messages']
    for counter in counters:
        await db.counters.insert_one({'_id': counter, 'seq': 0})
    
    # Clear existing collections
    for collection in counters:
        await db[collection].delete_many({})
    
    # Create indexes
    await db.users.create_index('email', unique=True)
    await db.users.create_index('role')
    await db.subjects.create_index('code', unique=True)
    await db.topics.create_index('subject_id')
    await db.exams.create_index('subject_id')
    await db.questions.create_index([('exam_id', 1), ('question_number', 1)])
    await db.user_exam_attempts.create_index([('user_id', 1), ('status', 1)])
    await db.user_answers.create_index('attempt_id')
    
    print("✓ Indexes created")
    
    # Insert subjects
    subjects_data = [
        {'id': 1, 'name': 'Mathematics', 'code': 'MAT'},
        {'id': 2, 'name': 'English Language', 'code': 'ENG'},
        {'id': 3, 'name': 'Physics', 'code': 'PHY'},
        {'id': 4, 'name': 'Chemistry', 'code': 'CHE'},
        {'id': 5, 'name': 'Biology', 'code': 'BIO'},
        {'id': 6, 'name': 'Economics', 'code': 'ECO'},
        {'id': 7, 'name': 'Government', 'code': 'GOV'},
        {'id': 8, 'name': 'Literature in English', 'code': 'LIT'}
    ]
    
    for subject in subjects_data:
        await db.subjects.insert_one(subject)
        await db.counters.update_one({'_id': 'subjects'}, {'$set': {'seq': subject['id']}})
    
    print(f"✓ Inserted {len(subjects_data)} subjects")
    
    # Insert topics
    topics_data = [
        {'id': 1, 'subject_id': 1, 'name': 'Algebra'},
        {'id': 2, 'subject_id': 1, 'name': 'Geometry'},
        {'id': 3, 'subject_id': 1, 'name': 'Trigonometry'},
        {'id': 4, 'subject_id': 1, 'name': 'Calculus'},
        {'id': 5, 'subject_id': 1, 'name': 'Statistics'},
        {'id': 6, 'subject_id': 3, 'name': 'Mechanics'},
        {'id': 7, 'subject_id': 3, 'name': 'Electricity'},
        {'id': 8, 'subject_id': 3, 'name': 'Waves'},
        {'id': 9, 'subject_id': 4, 'name': 'Organic Chemistry'},
        {'id': 10, 'subject_id': 4, 'name': 'Inorganic Chemistry'},
        {'id': 11, 'subject_id': 5, 'name': 'Botany'},
        {'id': 12, 'subject_id': 5, 'name': 'Zoology'}
    ]
    
    for topic in topics_data:
        await db.topics.insert_one(topic)
        await db.counters.update_one({'_id': 'topics'}, {'$set': {'seq': topic['id']}})
    
    print(f"✓ Inserted {len(topics_data)} topics")
    
    # Insert sample exam
    exam_data = {
        'id': 1,
        'title': 'Mathematics Mock Test 1',
        'subject_id': 1,
        'duration_minutes': 60,
        'total_questions': 10
    }
    await db.exams.insert_one(exam_data)
    await db.counters.update_one({'_id': 'exams'}, {'$set': {'seq': 1}})
    
    print("✓ Inserted sample exam")
    
    # Insert sample questions
    questions_data = [
        {'id': 1, 'exam_id': 1, 'topic_id': 1, 'question_number': 1, 'content': 'What is the chemical symbol for Sodium?', 'option_a': 'So', 'option_b': 'Na', 'option_c': 'Sd', 'option_d': 'Sm', 'correct_option': 'B'},
        {'id': 2, 'exam_id': 1, 'topic_id': 1, 'question_number': 2, 'content': 'Simplify: 2x + 3x - 5x', 'option_a': '0', 'option_b': '10x', 'option_c': '-10x', 'option_d': 'x', 'correct_option': 'A'},
        {'id': 3, 'exam_id': 1, 'topic_id': 2, 'question_number': 3, 'content': 'If a triangle has angles 60°, 60°, and 60°, what type of triangle is it?', 'option_a': 'Right', 'option_b': 'Equilateral', 'option_c': 'Isosceles', 'option_d': 'Scalene', 'correct_option': 'B'},
        {'id': 4, 'exam_id': 1, 'topic_id': 1, 'question_number': 4, 'content': 'What is the square root of 144?', 'option_a': '11', 'option_b': '12', 'option_c': '13', 'option_d': '14', 'correct_option': 'B'},
        {'id': 5, 'exam_id': 1, 'topic_id': 1, 'question_number': 5, 'content': 'Solve for x: 2x + 5 = 15', 'option_a': '5', 'option_b': '10', 'option_c': '7.5', 'option_d': '4', 'correct_option': 'A'},
        {'id': 6, 'exam_id': 1, 'topic_id': 1, 'question_number': 6, 'content': 'What is 25% of 200?', 'option_a': '25', 'option_b': '50', 'option_c': '75', 'option_d': '100', 'correct_option': 'B'},
        {'id': 7, 'exam_id': 1, 'topic_id': 2, 'question_number': 7, 'content': 'A circle has a radius of 7cm. What is its diameter?', 'option_a': '7cm', 'option_b': '14cm', 'option_c': '21cm', 'option_d': '49cm', 'correct_option': 'B'},
        {'id': 8, 'exam_id': 1, 'topic_id': 2, 'question_number': 8, 'content': 'What is the value of π (pi) approximately?', 'option_a': '3.14', 'option_b': '2.71', 'option_c': '1.41', 'option_d': '4.20', 'correct_option': 'A'},
        {'id': 9, 'exam_id': 1, 'topic_id': 1, 'question_number': 9, 'content': 'If x = 3, what is 2x²?', 'option_a': '6', 'option_b': '12', 'option_c': '18', 'option_d': '36', 'correct_option': 'C'},
        {'id': 10, 'exam_id': 1, 'topic_id': 1, 'question_number': 10, 'content': 'Convert 0.75 to a fraction', 'option_a': '3/5', 'option_b': '2/3', 'option_c': '3/4', 'option_d': '4/5', 'correct_option': 'C'}
    ]
    
    for question in questions_data:
        await db.questions.insert_one(question)
        await db.counters.update_one({'_id': 'questions'}, {'$set': {'seq': question['id']}})
    
    print(f"✓ Inserted {len(questions_data)} questions")
    
    # Create admin user
    admin_password = 'admin123'
    hashed_pw = bcrypt.hashpw(admin_password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
    
    admin_user = {
        'id': 1,
        'full_name': 'Admin User',
        'email': 'admin@jambcbt.com',
        'password_hash': hashed_pw,
        'gender': 'Male',
        'role': 'admin'
    }
    
    await db.users.insert_one(admin_user)
    await db.counters.update_one({'_id': 'users'}, {'$set': {'seq': 1}})
    
    print(f"✓ Created admin user (email: admin@jambcbt.com, password: admin123)")
    
    client.close()
    print("\n🎉 MongoDB initialization complete!")
    print("\n📝 Next steps:")
    print("1. Login as admin: admin@jambcbt.com / admin123")
    print("2. Go to /admin to access admin dashboard")
    print("3. Upload questions in bulk via CSV/Excel")

if __name__ == "__main__":
    asyncio.run(init_mongodb())
