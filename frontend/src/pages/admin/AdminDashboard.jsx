import { useEffect, useState } from "react";
import { api } from "@/lib/apiClient";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { Users, BookOpen, ClipboardList, Briefcase, GraduationCap, FileCheck } from "lucide-react";

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  useEffect(() => { api.get("/analytics/summary").then(({ data }) => setData(data)).catch(() => {}); }, []);

  if (!data) return <div className="text-slate-400">Loading analytics…</div>;

  const cards = [
    { icon: Users, label: "Students", value: data.totals.students },
    { icon: GraduationCap, label: "Trainers", value: data.totals.trainers },
    { icon: BookOpen, label: "Subjects", value: data.totals.subjects },
    { icon: ClipboardList, label: "Assignments", value: data.totals.assignments },
    { icon: Briefcase, label: "Jobs Posted", value: data.totals.jobs },
    { icon: FileCheck, label: "Applications", value: data.totals.applications },
  ];

  return (
    <div data-testid="admin-dashboard" className="space-y-8">
      <div>
        <div className="overline">Admin · Overview</div>
        <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight mt-2">Control Room</h1>
        <p className="text-slate-500 mt-2 max-w-2xl">
          High-signal view of training operations across NexLearn.
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {cards.map((c) => (
          <div key={c.label} className="card-flat p-5" data-testid={`admin-kpi-${c.label.toLowerCase()}`}>
            <div className="flex items-center justify-between">
              <div className="overline">{c.label}</div>
              <c.icon size={14} className="text-[#002FA7]" />
            </div>
            <div className="font-display text-2xl font-bold mt-3">{c.value}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card-flat p-5">
          <div className="overline">Attendance % by subject</div>
          <h3 className="font-display text-lg font-semibold mt-1 mb-4">Attendance health</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={data.attendance_by_subject}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="subject" stroke="#94A3B8" fontSize={12} />
              <YAxis stroke="#94A3B8" fontSize={12} />
              <Tooltip />
              <Bar dataKey="percentage" fill="#002FA7" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card-flat p-5">
          <div className="overline">Enrollments</div>
          <h3 className="font-display text-lg font-semibold mt-1 mb-4">Students per subject</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={data.enrollments}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="subject" stroke="#94A3B8" fontSize={12} />
              <YAxis stroke="#94A3B8" fontSize={12} />
              <Tooltip />
              <Legend />
              <Bar dataKey="students" fill="#FF2400" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
