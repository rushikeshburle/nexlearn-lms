import { useEffect, useState } from "react";
import { api } from "@/lib/apiClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { toast } from "sonner";

export default function AttendanceAdmin() {
  const [subjects, setSubjects] = useState([]);
  const [students, setStudents] = useState([]);
  const [subjectId, setSubjectId] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [statusMap, setStatusMap] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get("/subjects").then(({ data }) => setSubjects(data));
    api.get("/users?role=student").then(({ data }) => setStudents(data));
  }, []);

  const enrolled = students.filter((s) => s.subject_ids?.includes(subjectId));

  const setStatus = (id, status) => setStatusMap({ ...statusMap, [id]: status });

  const save = async () => {
    if (!subjectId) return toast.error("Pick a subject");
    if (enrolled.length === 0) return toast.error("No students enrolled in this subject");
    setSaving(true);
    try {
      const records = enrolled.map((st) => ({ student_id: st.id, status: statusMap[st.id] || "present" }));
      await api.post("/attendance", { subject_id: subjectId, date, records });
      toast.success(`Attendance saved for ${date} · ${records.length} students`);
    } finally { setSaving(false); }
  };

  return (
    <div data-testid="attendance-admin" className="space-y-6">
      <div>
        <div className="overline">Admin</div>
        <h1 className="font-display text-3xl font-bold tracking-tight mt-2">Attendance</h1>
        <p className="text-sm text-slate-500 mt-1">Mark attendance for any subject on any date.</p>
      </div>

      <div className="card-flat p-5">
        <div className="flex items-end gap-3 flex-wrap">
          <div className="w-72">
            <Label className="overline">Subject</Label>
            <Select value={subjectId} onValueChange={setSubjectId}>
              <SelectTrigger className="mt-1" data-testid="att-subject"><SelectValue placeholder="Pick subject" /></SelectTrigger>
              <SelectContent>{subjects.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <Label className="overline">Date</Label>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="mt-1 w-44" data-testid="att-date" />
          </div>
          <Button onClick={save} disabled={saving || !subjectId || enrolled.length === 0} className="bg-[#002FA7] hover:bg-[#002480] text-white" data-testid="att-save-btn">
            {saving ? "Saving…" : "Save attendance"}
          </Button>
        </div>

        <div className="mt-6 border border-slate-200">
          {enrolled.map((st) => (
            <div key={st.id} className="flex items-center justify-between px-4 py-2 border-b last:border-0 border-slate-200" data-testid={`att-row-${st.id}`}>
              <div>
                <div className="font-medium text-sm">{st.name}</div>
                <div className="overline">{st.student_id || st.email}</div>
              </div>
              <div className="flex gap-2">
                {["present", "absent", "late"].map((s) => (
                  <button
                    key={s}
                    data-testid={`att-${st.id}-${s}`}
                    onClick={() => setStatus(st.id, s)}
                    className={`text-xs px-2 py-1 border ${(statusMap[st.id] || "present") === s
                      ? (s === "present" ? "bg-green-50 border-green-300 text-green-700" : s === "absent" ? "bg-red-50 border-red-300 text-red-700" : "bg-amber-50 border-amber-300 text-amber-700")
                      : "bg-white border-slate-200 text-slate-500"}`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ))}
          {subjectId && enrolled.length === 0 && (
            <div className="px-4 py-6 text-center text-sm text-slate-500">No students enrolled in this subject. Assign via Users page.</div>
          )}
          {!subjectId && (
            <div className="px-4 py-6 text-center text-sm text-slate-500">Pick a subject to load students.</div>
          )}
        </div>
      </div>
    </div>
  );
}
