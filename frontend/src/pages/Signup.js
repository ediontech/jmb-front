import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Brain } from "lucide-react";
import axios from "axios";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function Signup() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    full_name: "",
    email: "",
    password: "",
    gender: "Male"
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await axios.post(`${API}/auth/signup`, formData);
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('user', JSON.stringify(response.data.user));
      toast.success("Account created successfully!");
      navigate('/dashboard');
    } catch (error) {
      toast.error(error.response?.data?.detail || "Signup failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-white flex items-center justify-center px-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2 mb-4" data-testid="logo-link">
            <Brain className="w-10 h-10 text-emerald-700" />
            <span className="text-3xl font-black" style={{ fontFamily: 'Chivo, sans-serif' }}>JAMB CBT</span>
          </Link>
          <h1 className="text-3xl font-bold mt-4">Create Your Account</h1>
          <p className="text-slate-600 mt-2">Start your exam preparation journey</p>
        </div>

        <div className="bg-white p-8 rounded-lg border border-slate-200 shadow-lg">
          <form onSubmit={handleSubmit} data-testid="signup-form">
            <div className="space-y-4">
              <div>
                <Label htmlFor="full_name">Full Name</Label>
                <Input
                  id="full_name"
                  type="text"
                  required
                  className="h-12 bg-slate-50 border-slate-200 focus:ring-2 focus:ring-emerald-500"
                  value={formData.full_name}
                  onChange={(e) => setFormData({...formData, full_name: e.target.value})}
                  data-testid="signup-fullname-input"
                />
              </div>
              <div>
                <Label htmlFor="email">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  required
                  className="h-12 bg-slate-50 border-slate-200 focus:ring-2 focus:ring-emerald-500"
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
                  className="h-12 bg-slate-50 border-slate-200 focus:ring-2 focus:ring-emerald-500"
                  value={formData.password}
                  onChange={(e) => setFormData({...formData, password: e.target.value})}
                  data-testid="signup-password-input"
                />
                <p className="text-xs text-slate-500 mt-1">Minimum 6 characters</p>
              </div>
              <div>
                <Label>Select Gender</Label>
                <RadioGroup 
                  value={formData.gender} 
                  onValueChange={(value) => setFormData({...formData, gender: value})}
                  className="flex gap-4 mt-2"
                  data-testid="signup-gender-radio"
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="Male" id="male" />
                    <Label htmlFor="male" className="cursor-pointer">Male</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="Female" id="female" />
                    <Label htmlFor="female" className="cursor-pointer">Female</Label>
                  </div>
                </RadioGroup>
              </div>
              <Button 
                type="submit" 
                className="w-full h-12 bg-emerald-700 hover:bg-emerald-800 text-white"
                disabled={loading}
                data-testid="signup-submit-btn"
              >
                {loading ? "Creating Account..." : "Create Account"}
              </Button>
            </div>
          </form>
          <p className="text-center mt-6 text-sm text-slate-600">
            Already have an account?{" "}
            <Link to="/login" className="text-emerald-700 font-semibold hover:underline" data-testid="login-link">
              Login here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
