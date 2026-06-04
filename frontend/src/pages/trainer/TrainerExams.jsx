import { useEffect, useState } from "react";
import { api } from "@/lib/apiClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Trash2, Eye } from "lucide-react";
import { toast } from "sonner";

export default function TrainerExams() {
  const [exams, setExams] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    subject_id: "",
    title: "",
    duration_min: 30,
    questions: [{ q: "", options: ["", "", "", ""], correct_index: 0 }],
  });
  const [attemptsOpen, setAttemptsOpen] = useState(null);
  const [attempts, setAttempts] = useState([]);

  const load = async () => {
    const [e, s] = await Promise.all([api.get("/exams"), api.get("/subjects")]);
    setExams(e.data);
    setSubjects(s.data);
  };
  useEffect(() => { load().catch(() => {}); }, []);

  const updateQ = (i, patch) => {
    const next = [...form.questions];
    next[i] = { ...next[i], ...patch };
    setForm({ ...form, questions: next });
  };
  const updateOption = (i, oi, value) => {
    const next = [...form.questions];
    next[i].options[oi] = value;
    setForm({ ...form, questions: next });
  };
  const addQ = () => setForm({ ...form, questions: [...form.questions, { q: "", options: ["", "", "", ""], correct_index: 0 }] });
  const removeQ = (i) => setForm({ ...form, questions: form.questions.filter((_, j) => j !== i) });

  const create = async () => {
    if (!form.subject_id || !form.title) return toast.error("Subject & title required");
    if (form.questions.some((q) => !q.q || q.options.some((o) => !o))) return toast.error("Fill all questions and options");
    await api.post("/exams", { ...form, duration_min: Number(form.duration_min) || 30 });
    toast.success("Exam created");
    setOpen(false);
    setForm({ subject_id: "", title: "", duration_min: 30, questions: [{ q: "", options: ["", "", "", ""], correct_index: 0 }] });
    load();
  };
  const remove = async (id) => { if (confirm("Delete exam?")) { await api.delete(`/exams/${id}`); load(); } };

  const viewAttempts = async (exam) => {
    const { data } = await api.get(`/exams/${exam.id}/attempts`);
    setAttempts(data);
    setAttemptsOpen(exam);
  };

  return (
    <div data-testid="trainer-exams-page">
      <div className="flex items-end justify-between mb-6">
        <div>
          <div className="overline">Assessments</div>
          <h1 className="font-display text-3xl font-bold tracking-tight mt-2">Tests & Exams</h1>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-[#002FA7] hover:bg-[#002480] text-white" data-testid="add-exam-btn">
              <Plus size={16} className="mr-2" /> New exam
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader><DialogTitle>Create MCQ exam</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="overline">Subject</Label>
                  <Select value={form.subject_id} onValueChange={(v) => setForm({ ...form, subject_id: v })}>
                    <SelectTrigger data-testid="exam-subject"><SelectValue placeholder="Choose subject" /></SelectTrigger>
                    <SelectContent>
                      {subjects.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="overline">Duration (min)</Label>
                  <Input type="number" value={form.duration_min} onChange={(e) => setForm({ ...form, duration_min: e.target.value })} data-testid="exam-duration" />
                </div>
              </div>
              <div>
                <Label className="overline">Title</Label>
                <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} data-testid="exam-title" />
              </div>

              {form.questions.map((q, i) => (
                <div key={i} className="border border-slate-200 p-3 space-y-2" data-testid={`exam-q-${i}`}>
                  <div className="flex items-center justify-between">
                    <div className="overline">Question {i + 1}</div>
                    {form.questions.length > 1 && (
                      <button onClick={() => removeQ(i)} className="text-slate-400 hover:text-red-600"><Trash2 size={12} /></button>
                    )}
                  </div>
                  <Textarea placeholder="Question text" value={q.q} onChange={(e) => updateQ(i, { q: e.target.value })} rows={2} data-testid={`exam-q-text-${i}`} />
                  {q.options.map((opt, oi) => (
                    <div key={oi} className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => updateQ(i, { correct_index: oi })}
                        className={`w-6 h-6 rounded-full border-2 ${q.correct_index === oi ? "bg-green-500 border-green-500" : "border-slate-300"}`}
                        title="Mark as correct"
                        data-testid={`exam-q${i}-correct-${oi}`}
                      />
                      <Input
                        placeholder={`Option ${String.fromCharCode(65 + oi)}`}
                        value={opt}
                        onChange={(e) => updateOption(i, oi, e.target.value)}
                        data-testid={`exam-q${i}-opt-${oi}`}
                      />
                    </div>
                  ))}
                </div>
              ))}
              <Button variant="outline" onClick={addQ} className="w-full" data-testid="exam-add-q">+ Add question</Button>

              <Button onClick={create} className="w-full bg-[#002FA7] hover:bg-[#002480] text-white" data-testid="exam-create-btn">Create exam</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {exams.map((e) => (
          <div key={e.id} className="card-flat p-5" data-testid={`texam-${e.id}`}>
            <div className="overline">{e.questions?.length || 0} questions · {e.duration_min}m</div>
            <h3 className="font-display font-semibold mt-2">{e.title}</h3>
            <div className="mt-4 flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => viewAttempts(e)} data-testid={`view-att-${e.id}`}>
                <Eye size={14} className="mr-1.5" /> Attempts
              </Button>
              <button onClick={() => remove(e.id)} className="text-slate-400 hover:text-red-600"><Trash2 size={14} /></button>
            </div>
          </div>
        ))}
        {exams.length === 0 && (
          <div className="col-span-full border border-dashed border-slate-300 p-8 text-center text-slate-500">No exams yet.</div>
        )}
      </div>

      <Dialog open={!!attemptsOpen} onOpenChange={(v) => !v && setAttemptsOpen(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>{attemptsOpen?.title} · Attempts</DialogTitle></DialogHeader>
          <div className="border border-slate-200">
            {attempts.map((a) => (
              <div key={a.id} className="flex items-center justify-between px-4 py-3 border-b last:border-0 border-slate-200 text-sm" data-testid={`attempt-${a.id}`}>
                <div>
                  <div className="font-medium">{a.student_name}</div>
                  <div className="overline mt-0.5">{new Date(a.submitted_at).toLocaleString()}</div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-500">{a.correct}/{a.total}</span>
                  <span className="text-xs px-2 py-1 bg-green-50 text-green-700 border border-green-200">{a.score}%</span>
                </div>
              </div>
            ))}
            {attempts.length === 0 && <div className="px-4 py-6 text-center text-sm text-slate-500">No attempts yet.</div>}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
