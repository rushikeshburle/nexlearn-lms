import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import AppLayout from "@/components/AppLayout";
import Login from "@/pages/Login";
import Signup from "@/pages/Signup";
import { Toaster } from "@/components/ui/sonner";

import StudentDashboard from "@/pages/student/StudentDashboard";
import StudentSubjects from "@/pages/student/StudentSubjects";
import SubjectDetail from "@/pages/student/SubjectDetail";
import StudentAssignments from "@/pages/student/StudentAssignments";
import StudentAttendance from "@/pages/student/StudentAttendance";
import LiveClasses from "@/pages/student/LiveClasses";
import Placements from "@/pages/student/Placements";
import ChatPage from "@/pages/ChatPage";

import TrainerDashboard from "@/pages/trainer/TrainerDashboard";
import TrainerSubjects from "@/pages/trainer/TrainerSubjects";
import TrainerSubjectDetail from "@/pages/trainer/TrainerSubjectDetail";

import AdminDashboard from "@/pages/admin/AdminDashboard";
import UsersManagement from "@/pages/admin/UsersManagement";
import SubjectsManagement from "@/pages/admin/SubjectsManagement";
import JobsManagement from "@/pages/admin/JobsManagement";

function HomeRedirect() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === "admin") return <AdminDashboard />;
  if (user.role === "trainer") return <TrainerDashboard />;
  return <StudentDashboard />;
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<HomeRedirect />} />

            {/* Student */}
            <Route path="student/subjects" element={<ProtectedRoute roles={["student"]}><StudentSubjects /></ProtectedRoute>} />
            <Route path="student/subjects/:id" element={<ProtectedRoute roles={["student"]}><SubjectDetail /></ProtectedRoute>} />
            <Route path="student/assignments" element={<ProtectedRoute roles={["student"]}><StudentAssignments /></ProtectedRoute>} />
            <Route path="student/attendance" element={<ProtectedRoute roles={["student"]}><StudentAttendance /></ProtectedRoute>} />
            <Route path="student/live" element={<ProtectedRoute roles={["student"]}><LiveClasses /></ProtectedRoute>} />
            <Route path="student/chat" element={<ProtectedRoute roles={["student", "trainer", "admin"]}><ChatPage /></ProtectedRoute>} />
            <Route path="student/placements" element={<ProtectedRoute roles={["student"]}><Placements /></ProtectedRoute>} />

            {/* Trainer */}
            <Route path="trainer/subjects" element={<ProtectedRoute roles={["trainer", "admin"]}><TrainerSubjects /></ProtectedRoute>} />
            <Route path="trainer/subjects/:id" element={<ProtectedRoute roles={["trainer", "admin"]}><TrainerSubjectDetail /></ProtectedRoute>} />
            <Route path="trainer/assignments" element={<ProtectedRoute roles={["trainer", "admin"]}><TrainerSubjects /></ProtectedRoute>} />
            <Route path="trainer/attendance" element={<ProtectedRoute roles={["trainer", "admin"]}><TrainerSubjects /></ProtectedRoute>} />
            <Route path="trainer/chat" element={<ProtectedRoute roles={["trainer", "admin"]}><ChatPage /></ProtectedRoute>} />

            {/* Admin */}
            <Route path="admin/users" element={<ProtectedRoute roles={["admin"]}><UsersManagement /></ProtectedRoute>} />
            <Route path="admin/subjects" element={<ProtectedRoute roles={["admin"]}><SubjectsManagement /></ProtectedRoute>} />
            <Route path="admin/jobs" element={<ProtectedRoute roles={["admin"]}><JobsManagement /></ProtectedRoute>} />
            <Route path="admin/analytics" element={<ProtectedRoute roles={["admin"]}><AdminDashboard /></ProtectedRoute>} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <Toaster richColors position="top-right" />
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
