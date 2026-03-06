import { useState, useEffect } from "react";
import { Users, FileText, HelpCircle, TrendingUp } from "lucide-react";
import axios from "axios";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function AdminDashboard() {
  const [analytics, setAnalytics] = useState(null);
  const [recentActivity, setRecentActivity] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };
      
      const [analyticsRes, activityRes] = await Promise.all([
        axios.get(`${API}/admin/analytics/overview`, { headers }),
        axios.get(`${API}/admin/analytics/recent-activity`, { headers })
      ]);
      
      setAnalytics(analyticsRes.data);
      setRecentActivity(activityRes.data.recent_attempts);
    } catch (error) {
      toast.error("Failed to load analytics");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="text-center py-8">Loading...</div>;
  }

  return (
    <div>
      <h1 className="text-3xl font-bold mb-8">Admin Dashboard</h1>

      {/* Stats Grid */}
      <div className="grid md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-6 rounded-lg border border-slate-200" data-testid="stat-total-users">
          <div className="flex items-center gap-3">
            <Users className="w-10 h-10 text-emerald-600" />
            <div>
              <p className="text-sm text-slate-600">Total Users</p>
              <p className="text-3xl font-bold text-emerald-700">{analytics?.total_users || 0}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg border border-slate-200" data-testid="stat-total-exams">
          <div className="flex items-center gap-3">
            <FileText className="w-10 h-10 text-emerald-600" />
            <div>
              <p className="text-sm text-slate-600">Total Exams</p>
              <p className="text-3xl font-bold text-emerald-700">{analytics?.total_exams || 0}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg border border-slate-200" data-testid="stat-total-questions">
          <div className="flex items-center gap-3">
            <HelpCircle className="w-10 h-10 text-emerald-600" />
            <div>
              <p className="text-sm text-slate-600">Total Questions</p>
              <p className="text-3xl font-bold text-emerald-700">{analytics?.total_questions || 0}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg border border-slate-200" data-testid="stat-total-attempts">
          <div className="flex items-center gap-3">
            <TrendingUp className="w-10 h-10 text-emerald-600" />
            <div>
              <p className="text-sm text-slate-600">Total Attempts</p>
              <p className="text-3xl font-bold text-emerald-700">{analytics?.total_attempts || 0}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-lg border border-slate-200 p-6">
        <h2 className="text-xl font-bold mb-4">Recent Exam Attempts</h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b">
                <th className="text-left p-3">Student</th>
                <th className="text-left p-3">Exam</th>
                <th className="text-left p-3">Score</th>
                <th className="text-left p-3">Date</th>
              </tr>
            </thead>
            <tbody>
              {recentActivity.map((attempt) => (
                <tr key={attempt.id} className="border-b hover:bg-slate-50">
                  <td className="p-3">{attempt.full_name}</td>
                  <td className="p-3">{attempt.title}</td>
                  <td className="p-3 font-semibold text-emerald-700">{attempt.score}</td>
                  <td className="p-3">{new Date(attempt.completed_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
