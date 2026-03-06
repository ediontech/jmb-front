import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Brain } from "lucide-react";
import axios from "axios";
import { toast } from "sonner";
import { useState } from "react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function ContactUs() {
  const [formData, setFormData] = useState({
    full_name: "",
    email: "",
    message: ""
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await axios.post(`${API}/contact`, formData);
      toast.success("Message sent successfully!");
      setFormData({ full_name: "", email: "", message: "" });
    } catch (error) {
      toast.error("Failed to send message");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-white">
      <header className="border-b bg-white/80 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <Link to="/" className="flex items-center gap-2" data-testid="logo-link">
            <Brain className="w-8 h-8 text-emerald-700" />
            <span className="text-2xl font-black" style={{ fontFamily: 'Chivo, sans-serif' }}>JAMB CBT</span>
          </Link>
          <div className="flex gap-3">
            <Button variant="ghost" onClick={() => window.location.href = '/login'} data-testid="login-btn">
              Login
            </Button>
            <Button 
              className="bg-emerald-700 hover:bg-emerald-800" 
              onClick={() => window.location.href = '/signup'}
              data-testid="signup-btn"
            >
              Sign Up
            </Button>
          </div>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 py-20">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold mb-4">Contact Us</h1>
          <p className="text-slate-600 text-lg">Have questions? We'd love to hear from you.</p>
        </div>

        <div className="bg-white p-8 rounded-lg border border-slate-200 shadow-lg">
          <form onSubmit={handleSubmit} data-testid="contact-form">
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
                  data-testid="contact-name-input"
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
                  data-testid="contact-email-input"
                />
              </div>
              <div>
                <Label htmlFor="message">Message</Label>
                <textarea
                  id="message"
                  required
                  minLength={10}
                  className="w-full h-32 px-3 py-2 bg-slate-50 border border-slate-200 rounded-md focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  value={formData.message}
                  onChange={(e) => setFormData({...formData, message: e.target.value})}
                  data-testid="contact-message-input"
                />
                <p className="text-xs text-slate-500 mt-1">Minimum 10 characters</p>
              </div>
              <Button 
                type="submit" 
                className="w-full h-12 bg-emerald-700 hover:bg-emerald-800"
                disabled={loading}
                data-testid="contact-submit-btn"
              >
                {loading ? "Sending..." : "Send Message"}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
