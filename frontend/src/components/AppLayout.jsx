import { NavLink, useNavigate, Outlet } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import {
  LayoutDashboard, BookOpen, ClipboardList, CalendarCheck, MessagesSquare,
  Briefcase, Users, BarChart3, LogOut, GraduationCap, Radio, Sparkles, ClipboardCheck, Shield, Megaphone, Layers, FileBarChart,
} from "lucide-react";

const linksByRole = {
  admin: [
    { to: "/", label: "Overview", icon: LayoutDashboard },
    { to: "/admin/users", label: "Users", icon: Users },
    { to: "/admin/subjects", label: "Subjects", icon: BookOpen },
    { to: "/admin/batches", label: "Batches", icon: Layers },
    { to: "/admin/live", label: "Live Classes", icon: Radio },
    { to: "/admin/assignments", label: "Assignments", icon: ClipboardList },
    { to: "/admin/attendance", label: "Attendance", icon: CalendarCheck },
    { to: "/admin/exams", label: "Exams", icon: ClipboardCheck },
    { to: "/admin/chat", label: "Chat", icon: MessagesSquare },
    { to: "/admin/notifications", label: "Notifications", icon: Megaphone },
    { to: "/admin/devices", label: "Devices", icon: Shield },
    { to: "/admin/jobs", label: "Placements", icon: Briefcase },
    { to: "/admin/analytics", label: "Analytics", icon: BarChart3 },
    { to: "/admin/reports", label: "Reports", icon: FileBarChart },
  ],
  trainer: [
    { to: "/", label: "Dashboard", icon: LayoutDashboard },
    { to: "/trainer/subjects", label: "My Subjects", icon: BookOpen },
    { to: "/trainer/exams", label: "Exams", icon: ClipboardCheck },
    { to: "/trainer/chat", label: "Chat", icon: MessagesSquare },
  ],
  student: [
    { to: "/", label: "Dashboard", icon: LayoutDashboard },
    { to: "/student/subjects", label: "My Subjects", icon: BookOpen },
    { to: "/student/assignments", label: "Assignments", icon: ClipboardList },
    { to: "/student/exams", label: "Exams", icon: ClipboardCheck },
    { to: "/student/attendance", label: "Attendance", icon: CalendarCheck },
    { to: "/student/live", label: "Live Classes", icon: Radio },
    { to: "/student/chat", label: "Trainer Chat", icon: MessagesSquare },
    { to: "/student/ai", label: "AI Tutor", icon: Sparkles },
    { to: "/student/placements", label: "Placements", icon: Briefcase },
  ],
};

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const links = linksByRole[user?.role] || [];

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Top header */}
      <header
        data-testid="app-header"
        className="sticky top-0 z-50 flex items-center justify-between border-b border-slate-200 bg-white/95 backdrop-blur px-6 py-4"
      >
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 grid place-items-center bg-[#002FA7] text-white">
            <GraduationCap size={20} strokeWidth={2.25} />
          </div>
          <div>
            <div className="font-display font-bold text-lg tracking-tight leading-none">NexLearn</div>
            <div className="overline mt-1">Learning Management</div>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right hidden sm:block">
            <div className="text-sm font-medium" data-testid="header-user-name">{user?.name}</div>
            <div className="overline">{user?.role}</div>
          </div>
          <button
            data-testid="logout-btn"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-[#FF2400] transition-colors duration-200"
          >
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </header>

      <div className="grid grid-cols-12 min-h-[calc(100vh-65px)]">
        {/* Sidebar */}
        <aside className="col-span-12 md:col-span-3 lg:col-span-2 border-r border-slate-200 bg-[#F8FAFC]">
          <nav className="p-4 space-y-1" data-testid="sidebar-nav">
            <div className="overline px-2 pb-3">Menu</div>
            {links.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === "/"}
                data-testid={`nav-${label.toLowerCase().replace(/\s+/g, "-")}`}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2 text-sm transition-colors duration-200 border-l-2 ${
                    isActive
                      ? "border-[#002FA7] bg-white text-[#002FA7] font-medium"
                      : "border-transparent text-slate-600 hover:bg-white hover:text-slate-900"
                  }`
                }
              >
                <Icon size={16} strokeWidth={2} /> {label}
              </NavLink>
            ))}
          </nav>
          <div className="px-6 mt-8 text-xs text-slate-400">
            <div className="border-t border-slate-200 pt-4">
              Logged in as
              <div className="text-slate-700 font-medium mt-1">{user?.email}</div>
              {user?.student_id && (
                <div className="mt-1 font-mono text-[11px]">ID: {user.student_id}</div>
              )}
            </div>
          </div>
        </aside>

        <main className="col-span-12 md:col-span-9 lg:col-span-10 p-6 md:p-8 animate-fade-up">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
