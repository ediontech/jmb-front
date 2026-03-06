import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Edit, Trash } from "lucide-react";
import axios from "axios";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function SubjectsTopics() {
  const [subjects, setSubjects] = useState([]);
  const [topics, setTopics] = useState([]);
  const [showAddSubject, setShowAddSubject] = useState(false);
  const [newSubject, setNewSubject] = useState({ name: "", code: "" });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };
      const [subjectsRes, topicsRes] = await Promise.all([
        axios.get(`${API}/admin/subjects`, { headers }),
        axios.get(`${API}/admin/topics`, { headers })
      ]);
      setSubjects(subjectsRes.data.subjects);
      setTopics(topicsRes.data.topics);
    } catch (error) {
      toast.error("Failed to load data");
    }
  };

  const handleAddSubject = async () => {
    try {
      const token = localStorage.getItem('token');
      await axios.post(`${API}/admin/subjects`, newSubject, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Subject added");
      setNewSubject({ name: "", code: "" });
      setShowAddSubject(false);
      fetchData();
    } catch (error) {
      toast.error("Failed to add subject");
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Subjects & Topics</h1>
        <Button onClick={() => setShowAddSubject(!showAddSubject)} className="bg-emerald-700">
          <Plus className="w-4 h-4 mr-2" />
          Add Subject
        </Button>
      </div>

      {showAddSubject && (
        <div className="bg-white p-6 rounded-lg mb-6 border">
          <h3 className="font-bold mb-4">Add New Subject</h3>
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <Label>Subject Name</Label>
              <Input value={newSubject.name} onChange={(e) => setNewSubject({...newSubject, name: e.target.value})} />
            </div>
            <div>
              <Label>Subject Code</Label>
              <Input value={newSubject.code} onChange={(e) => setNewSubject({...newSubject, code: e.target.value})} />
            </div>
          </div>
          <Button onClick={handleAddSubject} className="bg-emerald-700">Save Subject</Button>
        </div>
      )}

      <div className="bg-white rounded-lg border p-6">
        <h2 className="text-xl font-bold mb-4">All Subjects</h2>
        <div className="space-y-3">
          {subjects.map((subject) => (
            <div key={subject.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
              <div>
                <p className="font-semibold">{subject.name}</p>
                <p className="text-sm text-slate-600">Code: {subject.code}</p>
                <p className="text-xs text-slate-500 mt-1">
                  {topics.filter(t => t.subject_id === subject.id).length} topics
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
