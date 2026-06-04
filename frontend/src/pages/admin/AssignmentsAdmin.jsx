import { useEffect, useState } from "react";
import { api } from "@/lib/apiClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Trash2, FileText } from "lucide-react";
import { toast } from "sonner";

export default function AssignmentsAdmin() {
  const [items, setItems] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ subject_id: "", title: "", description: "", deadline: "", max_marks: 100 });

  const load = async () => {
    const [a, s] = await Promise.all([api.get("/assignments"), api.get("/subjects")]);
    setItems(a.data);
    setSubjects(s.data);
  };
  useEffect(() => { load().catch(() => {}); }, []);

  const create = async () => {
    if (!form.subject_id || !form.title || !form.deadline) return toast.error("Fill subject, title and deadline");
    await api.post("/assignments", {
      ...form,
      deadline: new Date(form.deadline).toISOString(),
      max_marks: Number(form.max_marks) || 100,
    });
    toast.success("Assignment created");
    setOpen(false);
    setForm({ subject_id: "", title: "", description: "", deadline: "", max_marks: 100 });
    load();
  };
  const remove = async (id) => { if (confirm("Delete?")) { await api.delete(`/assignments/${id}`); load(); } };

  const sname = Object.fromEntries(subjects.map((s) => [s.id, s.name]));

  return (
    <div data-testid="assignments-admin">
      <div className="flex items-end justify-between mb-6">
        <div>
          <div className="overline">Admin</div>
          <h1 className="font-display text-3xl font-bold tracking-tight mt-2">Assignments</h1>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-[#002FA7] hover:bg-[#002480] text-white" data-testid="add-assn-btn">
              <Plus size={16} className="mr-2" /> New assignment
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Create assignment</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div>
                <Label className="overline">Subject</Label>
                <Select value={form.subject_id} onValueChange={(v) => setForm({ ...form, subject_id: v })}>
                  <SelectTrigger data-testid="assn-subject"><SelectValue placeholder="Pick subject" /></SelectTrigger>
                  <SelectContent>{subjects.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label className="overline">Title</Label><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} data-testid="assn-title-input" /></div>
              <div><Label className="overline">Description</Label><Textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label className="overline">Deadline</Label><Input type="datetime-local" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} data-testid="assn-deadline-input" /></div>
                <div><Label className="overline">Max marks</Label><Input type="number" value={form.max_marks} onChange={(e) => setForm({ ...form, max_marks: e.target.value })} /></div>
              </div>
              <Button onClick={create} className="w-full bg-[#002FA7] hover:bg-[#002480] text-white" data-testid="create-assn-btn">Create</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="border border-slate-200">
        {items.map((a) => (
          <div key={a.id} className="px-4 py-3 border-b last:border-0 border-slate-200 flex items-center justify-between" data-testid={`assn-row-${a.id}`}>
            <div>
              <div className="font-medium flex items-center gap-2"><FileText size={14} className="text-slate-400" /> {a.title}</div>
              <div className="overline mt-1">{sname[a.subject_id] || "Unknown"} · Due {new Date(a.deadline).toLocaleString()} · {a.max_marks} marks</div>
            </div>
            <button onClick={() => remove(a.id)} className="text-slate-400 hover:text-red-600"><Trash2 size={14} /></button>
          </div>
        ))}
        {items.length === 0 && <div className="px-4 py-8 text-center text-sm text-slate-500">No assignments yet.</div>}
      </div>
    </div>
  );
}
