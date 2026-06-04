import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import AppLayout from "@/components/AppLayout";
import Login from "@/pages/Login";
import Signup from "@/pages/Signup";
import ChangePassword from "@/pages/ChangePassword";
import { Toaster } from "@/components/ui/sonner";

import StudentDashboard from "@/pages/student/StudentDashboard";
import StudentSubjects from "@/pages/student/StudentSubjects";
import SubjectDetail from "@/pages/student/SubjectDetail";
import StudentAssignments from "@/pages/student/StudentAssignments";
import StudentAttendance from "@/pages/student/StudentAttendance";
import LiveClasses from "@/pages/student/LiveClasses";
import Placements from "@/pages/student/Placements";
import StudentExams from "@/pages/student/StudentExams";
import TakeExam from "@/pages/student/TakeExam";
import AIDoubt from "@/pages/AIDoubt";
import ChatPage from "@/pages/ChatPage";

import TrainerDashboard from "@/pages/trainer/TrainerDashboard";
import TrainerSubjects from "@/pages/trainer/TrainerSubjects";
import TrainerSubjectDetail from "@/pages/trainer/TrainerSubjectDetail";
import TrainerExams from "@/pages/trainer/TrainerExams";

import AdminDashboard from "@/pages/admin/AdminDashboard";
import UsersManagement from "@/pages/admin/UsersManagement";
import SubjectsManagement from "@/pages/admin/SubjectsManagement";
import JobsManagement from "@/pages/admin/JobsManagement";
import DevicesAdmin from "@/pages/admin/DevicesAdmin";
import NotificationsAdmin from "@/pages/admin/NotificationsAdmin";
import BatchesAdmin from "@/pages/admin/BatchesAdmin";
import ReportsAdmin from "@/pages/admin/ReportsAdmin";
import LiveClassesAdmin from "@/pages/admin/LiveClassesAdmin";
import AssignmentsAdmin from "@/pages/admin/AssignmentsAdmin";
import AttendanceAdmin from "@/pages/admin/AttendanceAdmin";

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
          <Route path="/change-password" element={<ChangePassword />} />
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
            <Route path="student/exams" element={<ProtectedRoute roles={["student"]}><StudentExams /></ProtectedRoute>} />
            <Route path="student/exams/:id" element={<ProtectedRoute roles={["student"]}><TakeExam /></ProtectedRoute>} />
            <Route path="student/ai" element={<ProtectedRoute roles={["student", "trainer", "admin"]}><AIDoubt /></ProtectedRoute>} />

            {/* Trainer */}
            <Route path="trainer/subjects" element={<ProtectedRoute roles={["trainer", "admin"]}><TrainerSubjects /></ProtectedRoute>} />
            <Route path="trainer/subjects/:id" element={<ProtectedRoute roles={["trainer", "admin"]}><TrainerSubjectDetail /></ProtectedRoute>} />
            <Route path="trainer/exams" element={<ProtectedRoute roles={["trainer", "admin"]}><TrainerExams /></ProtectedRoute>} />
            <Route path="trainer/chat" element={<ProtectedRoute roles={["trainer", "admin"]}><ChatPage /></ProtectedRoute>} />

            {/* Admin */}
            <Route path="admin/users" element={<ProtectedRoute roles={["admin"]}><UsersManagement /></ProtectedRoute>} />
            <Route path="admin/subjects" element={<ProtectedRoute roles={["admin"]}><SubjectsManagement /></ProtectedRoute>} />
            <Route path="admin/subjects/:id" element={<ProtectedRoute roles={["admin"]}><TrainerSubjectDetail /></ProtectedRoute>} />
            <Route path="admin/batches" element={<ProtectedRoute roles={["admin"]}><BatchesAdmin /></ProtectedRoute>} />
            <Route path="admin/live" element={<ProtectedRoute roles={["admin"]}><LiveClassesAdmin /></ProtectedRoute>} />
            <Route path="admin/assignments" element={<ProtectedRoute roles={["admin"]}><AssignmentsAdmin /></ProtectedRoute>} />
            <Route path="admin/attendance" element={<ProtectedRoute roles={["admin"]}><AttendanceAdmin /></ProtectedRoute>} />
            <Route path="admin/exams" element={<ProtectedRoute roles={["admin"]}><TrainerExams /></ProtectedRoute>} />
            <Route path="admin/chat" element={<ProtectedRoute roles={["admin"]}><ChatPage /></ProtectedRoute>} />
            <Route path="admin/notifications" element={<ProtectedRoute roles={["admin"]}><NotificationsAdmin /></ProtectedRoute>} />
            <Route path="admin/devices" element={<ProtectedRoute roles={["admin"]}><DevicesAdmin /></ProtectedRoute>} />
            <Route path="admin/jobs" element={<ProtectedRoute roles={["admin"]}><JobsManagement /></ProtectedRoute>} />
            <Route path="admin/analytics" element={<ProtectedRoute roles={["admin"]}><AdminDashboard /></ProtectedRoute>} />
            <Route path="admin/reports" element={<ProtectedRoute roles={["admin"]}><ReportsAdmin /></ProtectedRoute>} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <Toaster richColors position="top-right" />
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
