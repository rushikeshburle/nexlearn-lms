import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/lib/apiClient";
import { courseImageFor } from "./StudentDashboard";

export default function StudentSubjects() {
  const [subjects, setSubjects] = useState([]);
  useEffect(() => {
    api.get("/subjects").then(({ data }) => setSubjects(data)).catch(() => {});
  }, []);

  return (
    <div data-testid="student-subjects-page">
      <div className="overline">My Courses</div>
      <h1 className="font-display text-3xl font-bold tracking-tight mt-2 mb-6">All Subjects</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {subjects.map((s) => (
          <Link
            key={s.id}
            to={`/student/subjects/${s.id}`}
            data-testid={`subject-link-${s.code}`}
            className="card-flat overflow-hidden block group"
          >
            <div className="h-32 bg-slate-900 relative overflow-hidden">
              <img src={courseImageFor(s.code)} alt={s.name} className="w-full h-full object-cover opacity-80 group-hover:opacity-100" />
              <div className="absolute top-3 left-3 px-2 py-0.5 bg-white text-[#002FA7] text-xs font-mono font-semibold">{s.code}</div>
            </div>
            <div className="p-4">
              <div className="font-display font-semibold text-lg">{s.name}</div>
              <div className="text-xs text-slate-500 mt-1">{s.description || "—"}</div>
              <div className="overline mt-3">Trainer · {s.trainer_name}</div>
            </div>
          </Link>
        ))}
        {subjects.length === 0 && (
          <div className="col-span-full border border-dashed border-slate-300 p-8 text-center text-slate-500">No subjects yet.</div>
        )}
      </div>
    </div>
  );
}
