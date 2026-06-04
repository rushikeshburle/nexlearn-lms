import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/lib/apiClient";
import { useAuth } from "@/context/AuthContext";
import { ArrowRight, BookOpen, ClipboardList, CalendarCheck, Briefcase } from "lucide-react";
import NotificationsBanner from "@/components/NotificationsBanner";

const courseImages = {
  PFS: "https://images.unsplash.com/photo-1542831371-29b0f74f9713?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzOTB8MHwxfHNlYXJjaHwzfHxjb2RpbmclMjBwcm9ncmFtbWluZyUyMHRlY2hub2xvZ3l8ZW58MHx8fHwxNzgwMDgyNzUxfDA&ixlib=rb-4.1.0&q=85",
  JFS: "https://images.unsplash.com/photo-1461749280684-dccba630e2f6?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzOTB8MHwxfHNlYXJjaHwyfHxjb2RpbmclMjBwcm9ncmFtbWluZyUyMHRlY2hub2xvZ3l8ZW58MHx8fHwxNzgwMDgyNzUxfDA&ixlib=rb-4.1.0&q=85",
  AIML: "https://images.unsplash.com/photo-1607799279861-4dd421887fb3?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzOTB8MHwxfHNlYXJjaHw0fHxjb2RpbmclMjBwcm9ncmFtbWluZyUyMHRlY2hub2xvZ3l8ZW58MHx8fHwxNzgwMDgyNzUxfDA&ixlib=rb-4.1.0&q=85",
  DA: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?crop=entropy&cs=srgb&fm=jpg&w=800&q=80",
  PBI: "https://images.unsplash.com/photo-1551288259-cd19f3673bf2?crop=entropy&cs=srgb&fm=jpg&w=800&q=80",
};
export function courseImageFor(code) {
  return courseImages[code] || courseImages.PFS;
}

export default function StudentDashboard() {
  const { user } = useAuth();
  const [subjects, setSubjects] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [live, setLive] = useState([]);

  useEffect(() => {
    (async () => {
      const [s, a, att, l] = await Promise.all([
        api.get("/subjects"),
        api.get("/assignments"),
        api.get("/attendance/summary"),
        api.get("/live-classes"),
      ]);
      setSubjects(s.data);
      setAssignments(a.data);
      setAttendance(att.data);
      setLive(l.data);
    })().catch(() => {});
  }, []);

  const pending = assignments.filter((a) => !a.my_submission);
  const avgAttendance = attendance.length
    ? Math.round(attendance.reduce((acc, c) => acc + c.percentage, 0) / attendance.length)
    : 0;

  return (
    <div className="space-y-8" data-testid="student-dashboard">
      <NotificationsBanner />
      <div>
        <div className="overline">Student Dashboard</div>
        <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight mt-2">
          Hello, {user?.name?.split(" ")[0]}.
        </h1>
        <p className="text-slate-500 mt-2 max-w-2xl">
          Your subjects, assignments, attendance, and live classes — in one tight view.
        </p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Kpi icon={BookOpen} label="My Subjects" value={subjects.length} />
        <Kpi icon={ClipboardList} label="Pending Assignments" value={pending.length} />
        <Kpi icon={CalendarCheck} label="Attendance Avg" value={`${avgAttendance}%`} />
        <Kpi icon={Briefcase} label="Upcoming Live" value={live.length} />
      </div>

      {/* Subjects */}
      <div>
        <div className="flex items-end justify-between mb-4">
          <div>
            <div className="overline">Courses</div>
            <h2 className="font-display text-2xl font-semibold mt-1">My Subjects</h2>
          </div>
          <Link to="/student/subjects" className="text-sm text-[#002FA7] hover:underline inline-flex items-center gap-1">
            See all <ArrowRight size={14} />
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {subjects.slice(0, 6).map((s) => (
            <Link
              key={s.id}
              to={`/student/subjects/${s.id}`}
              data-testid={`subject-card-${s.code}`}
              className="card-flat overflow-hidden block group"
            >
              <div className="h-32 bg-slate-900 relative overflow-hidden">
                <img
                  src={courseImageFor(s.code)}
                  alt={s.name}
                  className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity duration-300"
                />
                <div className="absolute top-3 left-3 px-2 py-0.5 bg-white text-[#002FA7] text-xs font-mono font-semibold">
                  {s.code}
                </div>
              </div>
              <div className="p-4">
                <div className="font-display font-semibold text-lg leading-tight">{s.name}</div>
                <div className="text-xs text-slate-500 mt-1 line-clamp-1">{s.description || "—"}</div>
                <div className="overline mt-3">Trainer · {s.trainer_name}</div>
              </div>
            </Link>
          ))}
          {subjects.length === 0 && (
            <div className="col-span-full border border-dashed border-slate-300 p-8 text-center text-slate-500">
              You are not enrolled in any subjects yet. Contact your administrator.
            </div>
          )}
        </div>
      </div>

      {/* Pending assignments */}
      <div>
        <div className="overline">Action Required</div>
        <h2 className="font-display text-2xl font-semibold mt-1 mb-4">Pending Assignments</h2>
        <div className="border border-slate-200">
          {pending.slice(0, 5).map((a) => (
            <div key={a.id} className="flex items-center justify-between border-b border-slate-200 last:border-0 px-4 py-3">
              <div>
                <div className="font-medium text-sm">{a.title}</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  Deadline: {new Date(a.deadline).toLocaleString()}
                </div>
              </div>
              <Link to={`/student/assignments`} className="text-sm text-[#002FA7] hover:underline">Submit →</Link>
            </div>
          ))}
          {pending.length === 0 && (
            <div className="px-4 py-6 text-sm text-slate-500 text-center">No pending assignments.</div>
          )}
        </div>
      </div>
    </div>
  );
}

function Kpi({ icon: Icon, label, value }) {
  return (
    <div className="card-flat p-5" data-testid={`kpi-${label.toLowerCase().replace(/\s+/g, "-")}`}>
      <div className="flex items-center justify-between">
        <div className="overline">{label}</div>
        <Icon size={16} className="text-[#002FA7]" />
      </div>
      <div className="font-display text-3xl font-bold mt-3 tracking-tight">{value}</div>
    </div>
  );
}
