import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Brain, BookOpen, Trophy, Clock, LogOut, User } from "lucide-react";
import axios from "axios";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function Dashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState({
    total_attempts: 0,
    average_score: 0,
    average_percentage: 0,
    recent_attempts: []
  });
  const [subjects, setSubjects] = useState([]);
  const [exams, setExams] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState(null);

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) {
      setUser(JSON.parse(userData));
    }
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };
      
      const [statsRes, subjectsRes, examsRes] = await Promise.all([
        axios.get(`${API}/dashboard/stats`, { headers }),
        axios.get(`${API}/subjects`, { headers }),
        axios.get(`${API}/exams`, { headers })
      ]);
      
      setStats(statsRes.data);
      setSubjects(subjectsRes.data.subjects);
      setExams(examsRes.data.exams);
    } catch (error) {
      console.error("Error fetching data:", error);
      if (error.response?.status === 401) {
        toast.error("Session expired. Please login again.");
        handleLogout();
      }
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const startExam = async (examId) => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(
        `${API}/exam/start`,
        { exam_id: examId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      navigate(`/practice/${examId}`, { state: { attemptData: response.data } });
    } catch (error) {
      toast.error("Failed to start exam");
    }
  };

  const filteredExams = selectedSubject
    ? exams.filter(exam => exam.subject_code === selectedSubject)
    : exams;

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-gradient-to-r from-emerald-800 to-emerald-900 text-white">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <Brain className="w-10 h-10" />
              <div>
                <h1 className="text-2xl font-black" style={{ fontFamily: 'Chivo, sans-serif' }}>JAMB CBT</h1>
                <p className="text-emerald-200 text-sm">Student Dashboard</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2" data-testid="user-profile">
                <User className="w-5 h-5" />
                <span className="font-semibold">{user?.full_name}</span>
              </div>
              <Button 
                variant="ghost" 
                className="text-white hover:bg-emerald-700"
                onClick={handleLogout}
                data-testid="logout-btn"
              >
                <LogOut className="w-5 h-5 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h2 className="text-3xl font-bold mb-2">Welcome back, {user?.full_name}!</h2>
          <p className="text-slate-600">Ready to practice for your JAMB exam?</p>
        </div>

        {/* Stats Grid */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg border border-slate-200" data-testid="stat-total-attempts">
            <div className="flex items-center gap-3 mb-2">
              <BookOpen className="w-8 h-8 text-emerald-700" />
              <div>
                <p className="text-slate-600 text-sm">Total Attempts</p>
                <p className="text-3xl font-black text-emerald-700">{stats.total_attempts}</p>
              </div>
            </div>
          </div>
          <div className="bg-white p-6 rounded-lg border border-slate-200" data-testid="stat-avg-score">
            <div className="flex items-center gap-3 mb-2">
              <Trophy className="w-8 h-8 text-emerald-700" />
              <div>
                <p className="text-slate-600 text-sm">Average Score</p>
                <p className="text-3xl font-black text-emerald-700">{stats.average_score}</p>
              </div>
            </div>
          </div>
          <div className="bg-white p-6 rounded-lg border border-slate-200" data-testid="stat-avg-percentage">
            <div className="flex items-center gap-3 mb-2">
              <Clock className="w-8 h-8 text-emerald-700" />
              <div>
                <p className="text-slate-600 text-sm">Average Percentage</p>
                <p className="text-3xl font-black text-emerald-700">{stats.average_percentage}%</p>
              </div>
            </div>
          </div>
        </div>

        {/* Subject Filter */}
        <div className="bg-white p-6 rounded-lg border border-slate-200 mb-8">
          <h3 className="text-xl font-bold mb-4">Select Subject</h3>
          <div className="flex flex-wrap gap-3">
            <Button
              variant={selectedSubject === null ? "default" : "outline"}
              className={selectedSubject === null ? "bg-emerald-700 hover:bg-emerald-800" : ""}
              onClick={() => setSelectedSubject(null)}
              data-testid="filter-all-subjects"
            >
              All Subjects
            </Button>
            {subjects.map((subject) => (
              <Button
                key={subject.id}
                variant={selectedSubject === subject.code ? "default" : "outline"}
                className={selectedSubject === subject.code ? "bg-emerald-700 hover:bg-emerald-800" : ""}
                onClick={() => setSelectedSubject(subject.code)}
                data-testid={`filter-subject-${subject.code}`}
              >
                {subject.name}
              </Button>
            ))}
          </div>
        </div>

        {/* Available Exams */}
        <div className="bg-white p-6 rounded-lg border border-slate-200 mb-8">
          <h3 className="text-xl font-bold mb-4">Available Practice Exams</h3>
          <div className="grid md:grid-cols-2 gap-4">
            {filteredExams.map((exam) => (
              <div 
                key={exam.id} 
                className="p-6 border-l-4 border-emerald-500 bg-slate-50 rounded-lg"
                data-testid={`exam-card-${exam.id}`}
              >
                <h4 className="font-bold text-lg mb-2">{exam.title}</h4>
                <div className="flex items-center gap-4 text-sm text-slate-600 mb-4">
                  <span className="flex items-center gap-1">
                    <BookOpen className="w-4 h-4" />
                    {exam.subject_name}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    {exam.duration_minutes} mins
                  </span>
                  <span>{exam.total_questions} questions</span>
                </div>
                <Button 
                  className="bg-emerald-700 hover:bg-emerald-800 w-full"
                  onClick={() => startExam(exam.id)}
                  data-testid={`start-exam-btn-${exam.id}`}
                >
                  Start Practice
                </Button>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Attempts */}
        {stats.recent_attempts.length > 0 && (
          <div className="bg-white p-6 rounded-lg border border-slate-200">
            <h3 className="text-xl font-bold mb-4">Recent Attempts</h3>
            <div className="space-y-3">
              {stats.recent_attempts.map((attempt) => (
                <div 
                  key={attempt.id} 
                  className="flex justify-between items-center p-4 bg-slate-50 rounded-lg"
                  data-testid={`recent-attempt-${attempt.id}`}
                >
                  <div>
                    <p className="font-semibold">{attempt.exam_title}</p>
                    <p className="text-sm text-slate-600">{attempt.subject_name}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-emerald-700">
                      {attempt.score}/{attempt.total_questions}
                    </p>
                    <p className="text-sm text-slate-600">
                      {Math.round((attempt.score / attempt.total_questions) * 100)}%
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
