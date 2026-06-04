import { useEffect, useState } from "react";
import { api } from "@/lib/apiClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Trash2, Users as UsersIcon } from "lucide-react";
import { toast } from "sonner";

export default function BatchesAdmin() {
  const [batches, setBatches] = useState([]);
  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", course_subject_ids: [], student_ids: [], start_date: "", end_date: "" });

  const load = async () => {
    const [b, s, sub] = await Promise.all([
      api.get("/batches"),
      api.get("/users?role=student"),
      api.get("/subjects"),
    ]);
    setBatches(b.data);
    setStudents(s.data);
    setSubjects(sub.data);
  };
  useEffect(() => { load().catch(() => {}); }, []);

  const create = async () => {
    if (!form.name) return toast.error("Batch name required");
    await api.post("/batches", form);
    toast.success("Batch created");
    setOpen(false);
    setForm({ name: "", course_subject_ids: [], student_ids: [], start_date: "", end_date: "" });
    load();
  };
  const remove = async (id) => { if (confirm("Delete?")) { await api.delete(`/batches/${id}`); load(); } };
  const toggle = (key, id) => {
    const set = new Set(form[key]);
    set.has(id) ? set.delete(id) : set.add(id);
    setForm({ ...form, [key]: Array.from(set) });
  };

  return (
    <div data-testid="batches-admin" className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <div className="overline">Admin</div>
          <h1 className="font-display text-3xl font-bold tracking-tight mt-2">Batches</h1>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-[#002FA7] hover:bg-[#002480] text-white" data-testid="add-batch-btn">
              <Plus size={16} className="mr-2" /> New batch
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
            <DialogHeader><DialogTitle>Create batch</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label className="overline">Name</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Python Batch Jan 2026" data-testid="batch-name" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label className="overline">Start</Label><Input type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} /></div>
                <div><Label className="overline">End</Label><Input type="date" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} /></div>
              </div>
              <div>
                <Label className="overline">Subjects</Label>
                <div className="flex flex-wrap gap-2 mt-1">
                  {subjects.map((s) => (
                    <button key={s.id} type="button" onClick={() => toggle("course_subject_ids", s.id)}
                      className={`text-xs px-2 py-1 border ${form.course_subject_ids.includes(s.id) ? "bg-[#002FA7] text-white border-[#002FA7]" : "bg-white border-slate-200"}`}>
                      {s.code}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <Label className="overline">Students ({form.student_ids.length})</Label>
                <div className="max-h-48 overflow-y-auto border border-slate-200 mt-1">
                  {students.map((st) => (
                    <label key={st.id} className="flex items-center gap-2 px-2 py-1 text-sm border-b last:border-0 border-slate-200 cursor-pointer hover:bg-slate-50">
                      <input type="checkbox" checked={form.student_ids.includes(st.id)} onChange={() => toggle("student_ids", st.id)} />
                      <span className="font-medium">{st.name}</span>
                      <span className="text-xs text-slate-400 font-mono ml-auto">{st.student_id}</span>
                    </label>
                  ))}
                </div>
              </div>
              <Button onClick={create} className="w-full bg-[#002FA7] hover:bg-[#002480] text-white" data-testid="create-batch-btn">Create</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {batches.map((b) => (
          <div key={b.id} className="card-flat p-5" data-testid={`batch-${b.id}`}>
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-display font-semibold text-lg">{b.name}</h3>
                <div className="overline mt-1">
                  {b.start_date ? `${b.start_date} → ${b.end_date || "ongoing"}` : "no dates"}
                </div>
              </div>
              <button onClick={() => remove(b.id)} className="text-slate-400 hover:text-red-600"><Trash2 size={14} /></button>
            </div>
            <div className="mt-4 flex items-center gap-4">
              <span className="text-sm flex items-center gap-1.5"><UsersIcon size={14} className="text-slate-400" /> {b.student_ids?.length || 0} students</span>
              <span className="overline">{b.course_subject_ids?.length || 0} subjects</span>
            </div>
          </div>
        ))}
        {batches.length === 0 && (
          <div className="col-span-full border border-dashed border-slate-300 p-8 text-center text-slate-500">No batches yet.</div>
        )}
      </div>
    </div>
  );
}
