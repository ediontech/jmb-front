import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Brain, Clock, Award, CheckCircle } from "lucide-react";
import axios from "axios";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function Landing() {
  const navigate = useNavigate();
  const [showSignup, setShowSignup] = useState(false);
  const [stats, setStats] = useState({
    total_students: 0,
    total_questions: 0,
    success_rate: 98
  });
  const [formData, setFormData] = useState({
    full_name: "",
    email: "",
    password: "",
    gender: "Male"
  });
  const [contactData, setContactData] = useState({
    full_name: "",
    email: "",
    message: ""
  });

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await axios.get(`${API}/stats/global`);
      setStats(response.data);
    } catch (error) {
      console.error("Error fetching stats:", error);
    }
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post(`${API}/auth/signup`, formData);
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('user', JSON.stringify(response.data.user));
      toast.success("Account created successfully!");
      navigate('/dashboard');
    } catch (error) {
      toast.error(error.response?.data?.detail || "Signup failed");
    }
  };

  const handleContact = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/contact`, contactData);
      toast.success("Message sent successfully!");
      setContactData({ full_name: "", email: "", message: "" });
    } catch (error) {
      toast.error("Failed to send message");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-white">
      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm fixed w-full top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Brain className="w-8 h-8 text-emerald-700" />
            <span className="text-2xl font-black" style={{ fontFamily: 'Chivo, sans-serif' }}>JAMB CBT</span>
          </div>
          <div className="flex gap-3">
            <Button variant="ghost" onClick={() => navigate('/login')} data-testid="header-login-btn">
              Login
            </Button>
            <Button 
              className="bg-emerald-700 hover:bg-emerald-800" 
              onClick={() => setShowSignup(true)}
              data-testid="header-signup-btn"
            >
              Get Started
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <h1 className="hero-title text-4xl sm:text-5xl lg:text-6xl mb-6 text-slate-900" data-testid="hero-title">
                Practice JAMB CBT Exactly Like the Real Exam
              </h1>
              <p className="text-lg text-slate-600 mb-8 leading-relaxed">
                Timed mock tests. Real CBT interface. Instant results with analytics.
              </p>
              <Button 
                size="lg" 
                className="bg-emerald-700 hover:bg-emerald-800 text-lg px-8 py-6 rounded-md cbt-button"
                onClick={() => setShowSignup(true)}
                data-testid="hero-start-practice-btn"
              >
                Start Practice
              </Button>
            </div>
            <div className="relative">
              <img 
                src="https://images.unsplash.com/photo-1655720348616-184ae7fad7e3?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NTYxOTJ8MHwxfHNlYXJjaHwyfHxhZnJpY2FuJTIwc3R1ZGVudHMlMjB1c2luZyUyMGNvbXB1dGVyJTIwZm9yJTIwZXhhbXxlbnwwfHx8fDE3NzI1NTQ1MjN8MA&ixlib=rb-4.1.0&q=85" 
                alt="Students practicing" 
                className="rounded-lg shadow-2xl"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid md:grid-cols-3 gap-8 text-center">
            <div data-testid="stat-students">
              <div className="stats-counter">{stats.total_students}</div>
              <p className="text-slate-600 text-lg">Students Practicing</p>
            </div>
            <div data-testid="stat-questions">
              <div className="stats-counter">{stats.total_questions}</div>
              <p className="text-slate-600 text-lg">Practice Questions</p>
            </div>
            <div data-testid="stat-success">
              <div className="stats-counter">{stats.success_rate}%</div>
              <p className="text-slate-600 text-lg">Success Improvement</p>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4" id="features">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-3xl md:text-4xl font-black text-center mb-12" style={{ fontFamily: 'Chivo, sans-serif' }}>
            Platform Features
          </h2>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="question-card p-8 rounded-lg" data-testid="feature-cbt-interface">
              <Brain className="w-12 h-12 text-emerald-700 mb-4" />
              <h3 className="text-xl font-bold mb-3">Real CBT Interface</h3>
              <p className="text-slate-600">Exact simulation of official JAMB system.</p>
            </div>
            <div className="question-card p-8 rounded-lg" data-testid="feature-timed-exams">
              <Clock className="w-12 h-12 text-emerald-700 mb-4" />
              <h3 className="text-xl font-bold mb-3">Timed Mock Exams</h3>
              <p className="text-slate-600">Simulate real exam pressure.</p>
            </div>
            <div className="question-card p-8 rounded-lg" data-testid="feature-analytics">
              <Award className="w-12 h-12 text-emerald-700 mb-4" />
              <h3 className="text-xl font-bold mb-3">Performance Analytics</h3>
              <p className="text-slate-600">Track strengths & weaknesses.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Signup Form Section */}
      {showSignup && (
        <section className="py-20 bg-slate-50 px-4" id="signup">
          <div className="max-w-md mx-auto bg-white p-8 rounded-lg border border-slate-200">
            <h2 className="text-2xl font-bold mb-6 text-center">Create Your Account</h2>
            <form onSubmit={handleSignup} data-testid="signup-form">
              <div className="space-y-4">
                <div>
                  <Label htmlFor="full_name">Full Name</Label>
                  <Input
                    id="full_name"
                    type="text"
                    required
                    className="h-12"
                    value={formData.full_name}
                    onChange={(e) => setFormData({...formData, full_name: e.target.value})}
                    data-testid="signup-fullname-input"
                  />
                </div>
                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    required
                    className="h-12"
                    value={formData.email}
                    onChange={(e) => setFormData({...formData, email: e.target.value})}
                    data-testid="signup-email-input"
                  />
                </div>
                <div>
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    type="password"
                    required
                    minLength={6}
                    className="h-12"
                    value={formData.password}
                    onChange={(e) => setFormData({...formData, password: e.target.value})}
                    data-testid="signup-password-input"
                  />
                </div>
                <div>
                  <Label>Select Gender</Label>
                  <RadioGroup 
                    value={formData.gender} 
                    onValueChange={(value) => setFormData({...formData, gender: value})}
                    data-testid="signup-gender-radio"
                  >
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="Male" id="male" />
                      <Label htmlFor="male">Male</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="Female" id="female" />
                      <Label htmlFor="female">Female</Label>
                    </div>
                  </RadioGroup>
                </div>
                <Button 
                  type="submit" 
                  className="w-full h-12 bg-emerald-700 hover:bg-emerald-800"
                  data-testid="signup-submit-btn"
                >
                  Create Account
                </Button>
              </div>
            </form>
            <p className="text-center mt-4 text-sm text-slate-600">
              Already have an account?{" "}
              <Link to="/login" className="text-emerald-700 font-semibold" data-testid="signup-login-link">
                Login here
              </Link>
            </p>
          </div>
        </section>
      )}

      {/* Contact Section */}
      <section className="py-20 px-4" id="contact">
        <div className="max-w-2xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-8">Contact Us</h2>
          <form onSubmit={handleContact} className="space-y-4" data-testid="contact-form">
            <div>
              <Label htmlFor="contact_name">Full Name</Label>
              <Input
                id="contact_name"
                required
                className="h-12"
                value={contactData.full_name}
                onChange={(e) => setContactData({...contactData, full_name: e.target.value})}
                data-testid="contact-name-input"
              />
            </div>
            <div>
              <Label htmlFor="contact_email">Email</Label>
              <Input
                id="contact_email"
                type="email"
                required
                className="h-12"
                value={contactData.email}
                onChange={(e) => setContactData({...contactData, email: e.target.value})}
                data-testid="contact-email-input"
              />
            </div>
            <div>
              <Label htmlFor="contact_message">Message</Label>
              <textarea
                id="contact_message"
                required
                className="w-full h-32 px-3 py-2 border border-slate-200 rounded-md focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                value={contactData.message}
                onChange={(e) => setContactData({...contactData, message: e.target.value})}
                data-testid="contact-message-input"
              />
            </div>
            <Button 
              type="submit" 
              className="w-full h-12 bg-emerald-700 hover:bg-emerald-800"
              data-testid="contact-submit-btn"
            >
              Send Message
            </Button>
          </form>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-20 bg-slate-50 px-4">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-12">Frequently Asked Questions</h2>
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-lg border border-slate-200" data-testid="faq-1">
              <h4 className="font-bold text-lg mb-2">Is this similar to the real JAMB CBT?</h4>
              <p className="text-slate-600">Yes. It replicates layout and timing system.</p>
            </div>
            <div className="bg-white p-6 rounded-lg border border-slate-200" data-testid="faq-2">
              <h4 className="font-bold text-lg mb-2">Can I track performance?</h4>
              <p className="text-slate-600">Yes. Analytics provided after each test.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-emerald-900 text-white py-8">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <p>&copy; 2026 JAMB CBT Practice Platform. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
