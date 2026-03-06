import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import axios from "axios";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function ExamsManagement() {
  const [exams, setExams] = useState([]);

  useEffect(() => {
    fetchExams();
  }, []);

  const fetchExams = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/admin/exams`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setExams(response.data.exams);
    } catch (error) {
      toast.error("Failed to load exams");
    }
  };

  return (
    <div>
      <h1 className="text-3xl font-bold mb-8">Exam Configuration</h1>
      <div className="bg-white rounded-lg border p-6">
        <table className="w-full">
          <thead>
            <tr className="border-b">
              <th className="text-left p-3">Exam Title</th>
              <th className="text-left p-3">Subject</th>
              <th className="text-left p-3">Duration</th>
              <th className="text-left p-3">Questions</th>
            </tr>
          </thead>
          <tbody>
            {exams.map((exam) => (
              <tr key={exam.id} className="border-b">
                <td className="p-3">{exam.title}</td>
                <td className="p-3">{exam.subject_name}</td>
                <td className="p-3">{exam.duration_minutes} mins</td>
                <td className="p-3">{exam.question_count}/{exam.total_questions}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
