import { useState, useEffect } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Clock, CheckCircle, AlertTriangle } from "lucide-react";
import axios from "axios";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function CBTInterface() {
  const { examId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  
  const [questions, setQuestions] = useState([]);
  const [attemptId, setAttemptId] = useState(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [timeRemaining, setTimeRemaining] = useState(3600); // 60 minutes default
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (location.state?.attemptData) {
      const { attempt_id, questions: examQuestions } = location.state.attemptData;
      setAttemptId(attempt_id);
      setQuestions(examQuestions);
      setLoading(false);
    } else {
      startExam();
    }
  }, []);

  useEffect(() => {
    if (timeRemaining > 0 && !loading) {
      const timer = setInterval(() => {
        setTimeRemaining((prev) => {
          if (prev <= 1) {
            handleSubmitExam();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [timeRemaining, loading]);

  const startExam = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(
        `${API}/exam/start`,
        { exam_id: parseInt(examId) },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setAttemptId(response.data.attempt_id);
      setQuestions(response.data.questions);
      setLoading(false);
    } catch (error) {
      toast.error("Failed to start exam");
      navigate('/dashboard');
    }
  };

  const handleAnswerChange = async (questionId, selectedOption) => {
    setAnswers({ ...answers, [questionId]: selectedOption });
    
    try {
      const token = localStorage.getItem('token');
      await axios.post(
        `${API}/exam/answer`,
        {
          attempt_id: attemptId,
          question_id: questionId,
          selected_option: selectedOption
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
    } catch (error) {
      console.error("Error saving answer:", error);
    }
  };

  const handleSubmitExam = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(
        `${API}/exam/complete`,
        { attempt_id: attemptId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success(`Exam completed! Your score: ${response.data.score}/${questions.length}`);
      navigate(`/results/${attemptId}`);
    } catch (error) {
      toast.error("Failed to submit exam");
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-xl">Loading exam...</p>
      </div>
    );
  }

  const currentQuestion = questions[currentQuestionIndex];
  const isAnswered = (qId) => answers[qId] !== undefined;

  return (
    <div className="min-h-screen exam-bg">
      {/* Top Bar with Timer */}
      <div className="bg-gradient-to-r from-emerald-800 to-emerald-900 text-white px-4 py-4 sticky top-0 z-50" data-testid="exam-header">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div>
            <h2 className="font-bold text-lg">JAMB CBT Practice</h2>
            <p className="text-sm text-emerald-200">Question {currentQuestionIndex + 1} of {questions.length}</p>
          </div>
          <div className="timer-red px-6 py-3 rounded-md flex items-center gap-2" data-testid="exam-timer">
            <Clock className="w-5 h-5" />
            <span className="text-xl font-bold">{formatTime(timeRemaining)}</span>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Question Section */}
          <div className="lg:col-span-2">
            <div className="bg-white p-8 rounded-lg border border-slate-200 shadow-lg" data-testid="question-container">
              <div className="mb-6">
                <span className="text-sm font-semibold text-emerald-700 bg-emerald-50 px-3 py-1 rounded">
                  Question {currentQuestion.question_number}
                </span>
              </div>
              
              <h3 className="text-xl mb-6 leading-relaxed" data-testid="question-text">
                {currentQuestion.content}
              </h3>

              <RadioGroup 
                value={answers[currentQuestion.id]} 
                onValueChange={(value) => handleAnswerChange(currentQuestion.id, value)}
                data-testid="answer-options"
              >
                <div className="space-y-4">
                  {['A', 'B', 'C', 'D'].map((option) => (
                    <div 
                      key={option}
                      className={`flex items-center space-x-3 p-4 rounded-lg border-2 transition-all ${
                        answers[currentQuestion.id] === option 
                          ? 'border-emerald-500 bg-emerald-50' 
                          : 'border-slate-200 hover:border-emerald-300'
                      }`}
                      data-testid={`option-${option}`}
                    >
                      <RadioGroupItem value={option} id={`option-${option}`} />
                      <Label htmlFor={`option-${option}`} className="flex-1 cursor-pointer">
                        <span className="font-semibold mr-2">{option}.</span>
                        {currentQuestion[`option_${option.toLowerCase()}`]}
                      </Label>
                    </div>
                  ))}
                </div>
              </RadioGroup>

              <div className="flex gap-3 mt-8">
                <Button
                  variant="outline"
                  disabled={currentQuestionIndex === 0}
                  onClick={() => setCurrentQuestionIndex(currentQuestionIndex - 1)}
                  data-testid="prev-question-btn"
                >
                  Previous
                </Button>
                {currentQuestionIndex < questions.length - 1 ? (
                  <Button
                    className="bg-emerald-700 hover:bg-emerald-800"
                    onClick={() => setCurrentQuestionIndex(currentQuestionIndex + 1)}
                    data-testid="next-question-btn"
                  >
                    Next Question
                  </Button>
                ) : (
                  <Button
                    className="bg-emerald-700 hover:bg-emerald-800"
                    onClick={handleSubmitExam}
                    data-testid="submit-exam-btn"
                  >
                    Submit Exam
                  </Button>
                )}
              </div>
            </div>
          </div>

          {/* Question Grid */}
          <div className="lg:col-span-1">
            <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-lg sticky top-24" data-testid="question-grid">
              <h4 className="font-bold mb-4">Question Navigator</h4>
              <div className="grid grid-cols-5 gap-2 mb-6">
                {questions.map((q, index) => (
                  <button
                    key={q.id}
                    onClick={() => setCurrentQuestionIndex(index)}
                    className={`w-10 h-10 rounded flex items-center justify-center font-semibold text-sm transition-all ${
                      index === currentQuestionIndex
                        ? 'bg-yellow-400 text-black'
                        : isAnswered(q.id)
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-300 text-slate-700'
                    }`}
                    data-testid={`nav-question-${index + 1}`}
                  >
                    {index + 1}
                  </button>
                ))}
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-yellow-400 rounded"></div>
                  <span>Current</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-emerald-600 rounded"></div>
                  <span>Answered</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-slate-300 rounded"></div>
                  <span>Not Answered</span>
                </div>
              </div>

              <div className="mt-6 p-4 bg-slate-50 rounded-lg">
                <p className="text-sm text-slate-600 mb-2">Progress</p>
                <p className="text-2xl font-bold text-emerald-700">
                  {Object.keys(answers).length}/{questions.length}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
