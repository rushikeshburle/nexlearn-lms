import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/lib/apiClient";
import { courseImageFor } from "@/pages/student/StudentDashboard";

export default function TrainerSubjects() {
  const [subjects, setSubjects] = useState([]);
  useEffect(() => { api.get("/subjects").then(({ data }) => setSubjects(data)); }, []);
  return (
    <div data-testid="trainer-subjects-page">
      <div className="overline">Teaching</div>
      <h1 className="font-display text-3xl font-bold tracking-tight mt-2 mb-6">My Subjects</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {subjects.map((s) => (
          <Link key={s.id} to={`/trainer/subjects/${s.id}`} className="card-flat overflow-hidden block" data-testid={`tsub-${s.code}`}>
            <div className="h-28 bg-slate-900 relative">
              <img src={courseImageFor(s.code)} alt={s.name} className="w-full h-full object-cover opacity-80" />
              <div className="absolute top-3 left-3 px-2 py-0.5 bg-white text-[#002FA7] text-xs font-mono font-semibold">{s.code}</div>
            </div>
            <div className="p-4">
              <div className="font-display font-semibold">{s.name}</div>
              <div className="overline mt-2">Open manage</div>
            </div>
          </Link>
        ))}
        {subjects.length === 0 && (
          <div className="col-span-full border border-dashed border-slate-300 p-8 text-center text-slate-500">
            You are not assigned to any subjects yet. Contact admin.
          </div>
        )}
      </div>
    </div>
  );
}
