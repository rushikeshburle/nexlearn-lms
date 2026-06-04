import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/lib/apiClient";
import { useAuth } from "@/context/AuthContext";
import { BookOpen, ClipboardList, Users, CalendarCheck } from "lucide-react";
import { courseImageFor } from "@/pages/student/StudentDashboard";
import NotificationsBanner from "@/components/NotificationsBanner";

export default function TrainerDashboard() {
  const { user } = useAuth();
  const [subjects, setSubjects] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [students, setStudents] = useState([]);

  useEffect(() => {
    (async () => {
      const [s, a, u] = await Promise.all([
        api.get("/subjects"),
        api.get("/assignments"),
        api.get("/users?role=student"),
      ]);
      setSubjects(s.data);
      setAssignments(a.data);
      setStudents(u.data);
    })().catch(() => {});
  }, []);

  return (
    <div data-testid="trainer-dashboard" className="space-y-8">
      <NotificationsBanner />
      <div>
        <div className="overline">Trainer Dashboard</div>
        <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight mt-2">
          Hello, {user?.name?.split(" ")[0]}.
        </h1>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Kpi icon={BookOpen} label="Subjects" value={subjects.length} />
        <Kpi icon={ClipboardList} label="Assignments" value={assignments.length} />
        <Kpi icon={Users} label="Students" value={students.length} />
        <Kpi icon={CalendarCheck} label="Today" value={new Date().toLocaleDateString()} />
      </div>

      <div>
        <h2 className="font-display text-2xl font-semibold mb-4">Assigned Subjects</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {subjects.map((s) => (
            <Link
              key={s.id}
              to={`/trainer/subjects/${s.id}`}
              data-testid={`trainer-subject-${s.code}`}
              className="card-flat overflow-hidden block group"
            >
              <div className="h-28 bg-slate-900 relative">
                <img src={courseImageFor(s.code)} alt={s.name} className="w-full h-full object-cover opacity-80" />
                <div className="absolute top-3 left-3 px-2 py-0.5 bg-white text-[#002FA7] text-xs font-mono font-semibold">{s.code}</div>
              </div>
              <div className="p-4">
                <div className="font-display font-semibold">{s.name}</div>
                <div className="overline mt-2">Manage materials, assignments & attendance</div>
              </div>
            </Link>
          ))}
          {subjects.length === 0 && (
            <div className="col-span-full border border-dashed border-slate-300 p-8 text-center text-slate-500">
              You are not assigned to any subjects yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Kpi({ icon: Icon, label, value }) {
  return (
    <div className="card-flat p-5">
      <div className="flex items-center justify-between">
        <div className="overline">{label}</div>
        <Icon size={16} className="text-[#002FA7]" />
      </div>
      <div className="font-display text-2xl font-bold mt-3 tracking-tight">{value}</div>
    </div>
  );
}
