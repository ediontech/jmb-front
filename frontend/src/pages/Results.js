import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Trophy, Clock, CheckCircle, XCircle, Home } from "lucide-react";
import axios from "axios";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function Results() {
  const { attemptId } = useParams();
  const navigate = useNavigate();
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showReview, setShowReview] = useState(false);

  useEffect(() => {
    fetchResults();
  }, [attemptId]);

  const fetchResults = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/exam/results/${attemptId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setResults(response.data);
    } catch (error) {
      toast.error("Failed to load results");
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-xl">Loading results...</p>
      </div>
    );
  }

  if (!results) return null;

  const { attempt, answers, time_taken_minutes, percentage } = results;
  const correctCount = answers.filter(a => a.is_correct).length;
  const incorrectCount = answers.length - correctCount;

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-gradient-to-r from-emerald-800 to-emerald-900 text-white py-6">
        <div className="max-w-7xl mx-auto px-4">
          <h1 className="text-3xl font-bold" data-testid="results-title">
            Exam Results
          </h1>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-4 py-8">
        {/* Score Card */}
        <div className="bg-white rounded-lg p-8 mb-8 shadow-lg border-l-4 border-emerald-500" data-testid="score-card">
          <div className="text-center mb-6">
            <Trophy className="w-20 h-20 mx-auto text-emerald-600 mb-4" />
            <h2 className="text-4xl font-black mb-2">{attempt.title}</h2>
            <p className="text-slate-600">{attempt.subject_name}</p>
          </div>

          <div className="grid md:grid-cols-4 gap-6 text-center">
            <div data-testid="score-stat">
              <p className="text-slate-600 text-sm mb-1">Your Score</p>
              <p className="text-4xl font-black text-emerald-700">
                {attempt.score}/{attempt.total_questions}
              </p>
            </div>
            <div data-testid="percentage-stat">
              <p className="text-slate-600 text-sm mb-1">Percentage</p>
              <p className="text-4xl font-black text-emerald-700">{percentage}%</p>
            </div>
            <div data-testid="time-stat">
              <p className="text-slate-600 text-sm mb-1">Time Taken</p>
              <p className="text-4xl font-black text-emerald-700">
                {time_taken_minutes || 0}<span className="text-xl">m</span>
              </p>
            </div>
            <div data-testid="status-stat">
              <p className="text-slate-600 text-sm mb-1">Status</p>
              <p className={`text-2xl font-black ${percentage >= 50 ? 'text-emerald-700' : 'text-red-600'}`}>
                {percentage >= 50 ? 'PASS' : 'FAIL'}
              </p>
            </div>
          </div>

          <div className="mt-6 pt-6 border-t flex justify-center gap-4">
            <div className="flex items-center gap-2" data-testid="correct-count">
              <CheckCircle className="w-5 h-5 text-emerald-600" />
              <span className="font-semibold">{correctCount} Correct</span>
            </div>
            <div className="flex items-center gap-2" data-testid="incorrect-count">
              <XCircle className="w-5 h-5 text-red-600" />
              <span className="font-semibold">{incorrectCount} Incorrect</span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-4 mb-8 justify-center">
          <Button
            variant="outline"
            onClick={() => navigate('/dashboard')}
            data-testid="back-dashboard-btn"
          >
            <Home className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Button>
          <Button
            className="bg-emerald-700 hover:bg-emerald-800"
            onClick={() => setShowReview(!showReview)}
            data-testid="review-answers-btn"
          >
            {showReview ? 'Hide Review' : 'Review Answers'}
          </Button>
        </div>

        {/* Answer Review */}
        {showReview && (
          <div className="bg-white rounded-lg p-6 shadow-lg" data-testid="answer-review">
            <h3 className="text-2xl font-bold mb-6">Answer Review</h3>
            <div className="space-y-6">
              {answers.map((answer, index) => (
                <div
                  key={answer.id}
                  className={`p-6 rounded-lg border-l-4 ${
                    answer.is_correct ? 'border-emerald-500 bg-emerald-50' : 'border-red-500 bg-red-50'
                  }`}
                  data-testid={`review-question-${index + 1}`}
                >
                  <div className="flex items-start gap-3 mb-3">
                    {answer.is_correct ? (
                      <CheckCircle className="w-6 h-6 text-emerald-600 flex-shrink-0 mt-1" />
                    ) : (
                      <XCircle className="w-6 h-6 text-red-600 flex-shrink-0 mt-1" />
                    )}
                    <div className="flex-1">
                      <p className="font-semibold mb-2">Question {index + 1}</p>
                      <p className="mb-4">{answer.content}</p>
                      
                      <div className="space-y-2">
                        <div className={`p-3 rounded ${
                          answer.selected_option === answer.correct_option
                            ? 'bg-emerald-100 border border-emerald-300'
                            : answer.selected_option === 'A' ? 'bg-red-100 border border-red-300' : 'bg-slate-100'
                        }`}>
                          <span className="font-semibold">A.</span> {answer.option_a}
                          {answer.selected_option === 'A' && !answer.is_correct && (
                            <span className="ml-2 text-sm text-red-600">(Your answer)</span>
                          )}
                          {answer.correct_option === 'A' && (
                            <span className="ml-2 text-sm text-emerald-600">(Correct)</span>
                          )}
                        </div>
                        <div className={`p-3 rounded ${
                          answer.selected_option === answer.correct_option && answer.selected_option === 'B'
                            ? 'bg-emerald-100 border border-emerald-300'
                            : answer.selected_option === 'B' ? 'bg-red-100 border border-red-300' : 'bg-slate-100'
                        }`}>
                          <span className="font-semibold">B.</span> {answer.option_b}
                          {answer.selected_option === 'B' && !answer.is_correct && (
                            <span className="ml-2 text-sm text-red-600">(Your answer)</span>
                          )}
                          {answer.correct_option === 'B' && (
                            <span className="ml-2 text-sm text-emerald-600">(Correct)</span>
                          )}
                        </div>
                        <div className={`p-3 rounded ${
                          answer.selected_option === answer.correct_option && answer.selected_option === 'C'
                            ? 'bg-emerald-100 border border-emerald-300'
                            : answer.selected_option === 'C' ? 'bg-red-100 border border-red-300' : 'bg-slate-100'
                        }`}>
                          <span className="font-semibold">C.</span> {answer.option_c}
                          {answer.selected_option === 'C' && !answer.is_correct && (
                            <span className="ml-2 text-sm text-red-600">(Your answer)</span>
                          )}
                          {answer.correct_option === 'C' && (
                            <span className="ml-2 text-sm text-emerald-600">(Correct)</span>
                          )}
                        </div>
                        <div className={`p-3 rounded ${
                          answer.selected_option === answer.correct_option && answer.selected_option === 'D'
                            ? 'bg-emerald-100 border border-emerald-300'
                            : answer.selected_option === 'D' ? 'bg-red-100 border border-red-300' : 'bg-slate-100'
                        }`}>
                          <span className="font-semibold">D.</span> {answer.option_d}
                          {answer.selected_option === 'D' && !answer.is_correct && (
                            <span className="ml-2 text-sm text-red-600">(Your answer)</span>
                          )}
                          {answer.correct_option === 'D' && (
                            <span className="ml-2 text-sm text-emerald-600">(Correct)</span>
                          )}
                        </div>
                      </div>
                    </div>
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
