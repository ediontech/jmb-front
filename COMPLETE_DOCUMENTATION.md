# JAMB CBT Practice Platform - Complete Documentation

## 🎉 Migration Complete: MySQL → MongoDB

The application has been successfully migrated from MySQL to MongoDB and is fully operational on the Emergent platform.

---

## 📊 System Overview

**Stack**: FastAPI + React + MongoDB
**Database**: MongoDB (Document-based NoSQL)
**Authentication**: JWT with bcrypt password hashing
**Admin System**: Full-featured admin panel with role-based access

---

## 🔐 Admin Access

**Admin Credentials:**
- Email: `admin@jambcbt.com`
- Password: `admin123`

**Admin Dashboard URL**: `/admin`

### Admin Capabilities:
1. **Dashboard Analytics**: View total users, exams, questions, attempts
2. **Bulk Question Upload**: Upload 1000+ questions via CSV/Excel
3. **Subject Management**: Create, edit, delete subjects
4. **Topic Management**: Organize questions by topics
5. **Exam Configuration**: Create and manage exams
6. **User Management**: View all users, change roles, delete users

---

## 📁 Database Structure (MongoDB Collections)

### 1. **users**
```javascript
{
  id: 1,                        // Auto-increment ID
  full_name: "Admin User",
  email: "admin@jambcbt.com",
  password_hash: "...",
  gender: "Male",
  role: "admin|student",        // Role-based access
  created_at: ISODate("...")
}
```

### 2. **subjects**
```javascript
{
  id: 1,
  name: "Mathematics",
  code: "MAT",
  created_at: ISODate("...")
}
```

### 3. **topics**
```javascript
{
  id: 1,
  subject_id: 1,
  name: "Algebra",
  created_at: ISODate("...")
}
```

### 4. **exams**
```javascript
{
  id: 1,
  title: "Mathematics Mock Test 1",
  subject_id: 1,
  duration_minutes: 60,
  total_questions: 10,
  created_at: ISODate("...")
}
```

### 5. **questions**
```javascript
{
  id: 1,
  exam_id: 1,
  topic_id: 1,                 // Optional categorization
  question_number: 1,
  content: "What is 2 + 2?",
  option_a: "3",
  option_b: "4",
  option_c: "5",
  option_d: "6",
  correct_option: "B",
  created_at: ISODate("...")
}
```

### 6. **user_exam_attempts**
```javascript
{
  id: 1,
  user_id: 1,
  exam_id: 1,
  score: 8,
  total_questions: 10,
  status: "completed|in_progress",
  started_at: ISODate("..."),
  completed_at: ISODate("...")
}
```

### 7. **user_answers**
```javascript
{
  id: 1,
  attempt_id: 1,
  question_id: 1,
  selected_option: "B",
  is_correct: true,
  answered_at: ISODate("...")
}
```

### 8. **contact_messages**
```javascript
{
  id: 1,
  full_name: "John Doe",
  email: "john@example.com",
  message: "Message text...",
  created_at: ISODate("...")
}
```

---

## 🚀 Quick Start Guide

### For Students:
1. **Signup**: `/signup` - Create account with email and gender
2. **Login**: `/login` - Access your dashboard
3. **Dashboard**: View stats, select subjects, start practice
4. **Take Exam**: Real CBT interface with timer
5. **View Results**: Detailed score breakdown and answer review

### For Admins:
1. **Login**: Use admin credentials
2. **Navigate**: `/admin` - Access admin dashboard
3. **Upload Questions**: Bulk upload via CSV/Excel
4. **Manage Content**: Add subjects, topics, exams
5. **Monitor**: View user activity and analytics

---

## 📤 Bulk Question Upload Guide

### CSV/Excel Format:

**Required Columns:**
- `exam_id` - ID of the exam (must exist)
- `question_number` - Sequential number (1, 2, 3...)
- `content` - Question text
- `option_a` - Option A text
- `option_b` - Option B text
- `option_c` - Option C text
- `option_d` - Option D text
- `correct_option` - Correct answer (A, B, C, or D)

**Optional Columns:**
- `topic_id` - Topic ID for categorization

### Sample CSV:
```csv
exam_id,topic_id,question_number,content,option_a,option_b,option_c,option_d,correct_option
1,1,11,"What is 5 + 7?","10","11","12","13","C"
1,1,12,"Solve: 3x = 15","x=3","x=5","x=6","x=10","B"
1,2,13,"Area of square with side 5cm?","20cm²","25cm²","30cm²","35cm²","B"
```

### Upload Steps:
1. Go to `/admin/questions/upload`
2. Download template (optional)
3. Prepare your CSV/Excel file
4. Drag and drop or click to upload
5. Review results (inserted count + any errors)

**Capacity**: Can handle 1000+ questions in a single upload

---

## 🔑 API Endpoints Reference

### Public Endpoints:
- `POST /api/auth/signup` - Create account
- `POST /api/auth/login` - Login
- `POST /api/contact` - Submit contact message
- `GET /api/subjects` - List subjects
- `GET /api/exams` - List exams
- `GET /api/stats/global` - Platform statistics

### Student Endpoints (Authenticated):
- `GET /api/auth/me` - Get current user
- `POST /api/exam/start` - Start exam attempt
- `POST /api/exam/answer` - Submit answer
- `POST /api/exam/complete` - Complete exam
- `GET /api/exam/results/{attempt_id}` - Get results
- `GET /api/dashboard/stats` - User statistics

### Admin Endpoints (Admin Only):
- `GET /api/admin/analytics/overview` - System analytics
- `GET /api/admin/analytics/recent-activity` - Recent attempts
- `GET/POST/PUT/DELETE /api/admin/subjects` - Subject CRUD
- `GET/POST/PUT/DELETE /api/admin/topics` - Topic CRUD
- `GET/POST/PUT/DELETE /api/admin/exams` - Exam CRUD
- `POST /api/admin/questions/bulk-upload` - Bulk upload
- `GET /api/admin/users` - List users
- `PUT /api/admin/users/role` - Update user role
- `DELETE /api/admin/users/{user_id}` - Delete user

---

## 🎨 Features Implemented

### ✅ Student Features:
- User registration with gender selection
- Secure login with JWT
- Interactive dashboard with performance stats
- Subject filtering
- Real CBT interface with:
  - 60-minute countdown timer
  - Question navigator (grid view)
  - Color-coded progress
  - Auto-save answers
- Complete results page with:
  - Score, percentage, time taken
  - Pass/Fail status
  - Question-by-question review
  - Correct answer highlighting

### ✅ Admin Features:
- Secure admin panel (role-based)
- Analytics dashboard
- Bulk question upload (CSV/Excel)
- Subject & topic management
- Exam configuration
- User management
- Recent activity monitoring

### ✅ Technical Features:
- MongoDB with auto-increment IDs
- JWT authentication
- Password hashing with bcrypt
- CORS configuration
- Async database operations
- Error handling and validation
- RESTful API design

---

## 💾 Database Backup

**Backup File**: `/app/jamb_cbt_mongodb_backup.tar.gz`

### Restore Database:
```bash
tar -xzf jamb_cbt_mongodb_backup.tar.gz
mongorestore --uri="mongodb://localhost:27017" mongodb_backup/
```

---

## 🎓 Pre-loaded Content

### Subjects (8):
1. Mathematics (MAT)
2. English Language (ENG)
3. Physics (PHY)
4. Chemistry (CHE)
5. Biology (BIO)
6. Economics (ECO)
7. Government (GOV)
8. Literature in English (LIT)

### Topics (12):
- Mathematics: Algebra, Geometry, Trigonometry, Calculus, Statistics
- Physics: Mechanics, Electricity, Waves
- Chemistry: Organic Chemistry, Inorganic Chemistry
- Biology: Botany, Zoology

### Sample Exam:
- **Title**: Mathematics Mock Test 1
- **Duration**: 60 minutes
- **Questions**: 10 pre-loaded questions

---

## 🔧 Development Commands

### Backend:
```bash
cd /app/backend
python3 init_mongodb.py  # Initialize database
sudo supervisorctl restart backend  # Restart server
tail -f /var/log/supervisor/backend.out.log  # View logs
```

### Frontend:
```bash
cd /app/frontend
yarn install  # Install dependencies
sudo supervisorctl restart frontend  # Restart
```

### Database:
```bash
mongodump --uri="mongodb://localhost:27017/jamb_cbt" --out=/tmp/backup
mongorestore --uri="mongodb://localhost:27017" /tmp/backup/
```

---

## 📊 Current Statistics

- **Total Users**: 3 (1 admin, 2 students)
- **Total Subjects**: 8
- **Total Topics**: 12
- **Total Exams**: 1
- **Total Questions**: 10
- **Total Attempts**: 2 completed

---

## 🌐 Live Application URLs

- **Homepage**: `/`
- **Signup**: `/signup`
- **Login**: `/login`
- **Dashboard**: `/dashboard`
- **Practice Exam**: `/practice/:examId`
- **Results**: `/results/:attemptId`
- **Contact**: `/contact`
- **Admin Panel**: `/admin`
- **Bulk Upload**: `/admin/questions/upload`
- **Subjects Management**: `/admin/subjects`
- **Exams Management**: `/admin/exams`

---

## 🎯 Testing Checklist (All ✅ Passed)

- [x] User signup and login
- [x] Admin login with role checking
- [x] Student dashboard with stats
- [x] Start exam (questions loaded)
- [x] Answer questions (auto-save)
- [x] Complete exam (score calculation)
- [x] View results page
- [x] Answer review functionality
- [x] Admin dashboard analytics
- [x] Bulk question upload page
- [x] Subject and topic listing
- [x] Contact form submission
- [x] MongoDB data persistence
- [x] JWT authentication
- [x] Role-based access control

---

## 🚀 Next Enhancements

1. **Add More Questions**: Use bulk upload to add questions for other subjects
2. **Create More Exams**: Configure exams for Physics, Chemistry, Biology, etc.
3. **User Analytics**: Detailed performance reports per subject/topic
4. **Leaderboard**: Top performers ranking
5. **Timed Practice**: Subject-wise timed practice sessions
6. **Mobile App**: React Native version
7. **Email Notifications**: Exam reminders, results notifications
8. **Payment Integration**: Premium features (Stripe integration ready)

---

## 📞 Support

For any issues or questions:
1. Check `/var/log/supervisor/backend.out.log` for backend errors
2. Check `/var/log/supervisor/frontend.out.log` for frontend errors
3. Verify MongoDB is running: `sudo supervisorctl status`
4. Test API endpoints with curl
5. Check browser console for frontend errors

---

**Built with ❤️ using FastAPI + React + MongoDB**
**Powered by Emergent Agent Platform**

Last Updated: March 6, 2026
