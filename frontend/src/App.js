import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import "@/App.css";
import Landing from "./pages/Landing";
import Signup from "./pages/Signup";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import CBTInterface from "./pages/CBTInterface";
import ContactUs from "./pages/ContactUs";
import Results from "./pages/Results";
import AdminLayout from "./pages/admin/AdminLayout";
import AdminDashboard from "./pages/admin/AdminDashboard";
import BulkQuestionUpload from "./pages/admin/BulkQuestionUpload";
import SubjectsTopics from "./pages/admin/SubjectsTopics";
import ExamsManagement from "./pages/admin/ExamsManagement";
import { Toaster } from "./components/ui/sonner";

function App() {
  const isAuthenticated = () => {
    return localStorage.getItem('token') !== null;
  };

  const PrivateRoute = ({ children }) => {
    return isAuthenticated() ? children : <Navigate to="/login" />;
  };

  const AdminRoute = ({ children }) => {
    if (!isAuthenticated()) return <Navigate to="/login" />;
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    return user.role === 'admin' ? children : <Navigate to="/dashboard" />;
  };

  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/login" element={<Login />} />
          <Route path="/contact" element={<ContactUs />} />
          <Route 
            path="/dashboard" 
            element={
              <PrivateRoute>
                <Dashboard />
              </PrivateRoute>
            } 
          />
          <Route 
            path="/practice/:examId" 
            element={
              <PrivateRoute>
                <CBTInterface />
              </PrivateRoute>
            } 
          />
          <Route 
            path="/results/:attemptId" 
            element={
              <PrivateRoute>
                <Results />
              </PrivateRoute>
            } 
          />
          <Route 
            path="/admin" 
            element={
              <AdminRoute>
                <AdminLayout />
              </AdminRoute>
            }
          >
            <Route index element={<AdminDashboard />} />
            <Route path="questions/upload" element={<BulkQuestionUpload />} />
            <Route path="subjects" element={<SubjectsTopics />} />
            <Route path="exams" element={<ExamsManagement />} />
          </Route>
        </Routes>
      </BrowserRouter>
      <Toaster position="top-right" richColors />
    </div>
  );
}

export default App;
