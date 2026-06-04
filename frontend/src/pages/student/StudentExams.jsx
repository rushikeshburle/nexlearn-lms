import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/lib/apiClient";
import { ClipboardCheck, Timer, Award } from "lucide-react";

export default function StudentExams() {
  const [exams, setExams] = useState([]);
  useEffect(() => { api.get("/exams").then(({ data }) => setExams(data)); }, []);

  return (
    <div data-testid="student-exams-page">
      <div className="overline">Assessments</div>
      <h1 className="font-display text-3xl font-bold tracking-tight mt-2 mb-6">Tests & Exams</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {exams.map((e) => (
          <div key={e.id} className="card-flat p-5" data-testid={`exam-card-${e.id}`}>
            <div className="flex items-center justify-between">
              <div className="overline flex items-center gap-1.5"><ClipboardCheck size={12} /> {e.questions?.length || 0} questions</div>
              <div className="overline flex items-center gap-1.5"><Timer size={12} /> {e.duration_min}m</div>
            </div>
            <h3 className="font-display font-semibold text-lg mt-3">{e.title}</h3>
            <div className="mt-4">
              {e.my_attempt ? (
                <div className="flex items-center justify-between">
                  <span className="text-xs px-2 py-1 bg-green-50 text-green-700 border border-green-200 inline-flex items-center gap-1">
                    <Award size={12} /> Score: {e.my_attempt.score}%
                  </span>
                  <span className="overline">{e.my_attempt.correct}/{e.my_attempt.total}</span>
                </div>
              ) : (
                <Link to={`/student/exams/${e.id}`} className="inline-block w-full text-center px-3 py-2 bg-[#002FA7] text-white text-sm hover:bg-[#002480]">
                  Start exam
                </Link>
              )}
            </div>
          </div>
        ))}
        {exams.length === 0 && (
          <div className="col-span-full border border-dashed border-slate-300 p-8 text-center text-slate-500">No exams scheduled yet.</div>
        )}
      </div>
    </div>
  );
}
