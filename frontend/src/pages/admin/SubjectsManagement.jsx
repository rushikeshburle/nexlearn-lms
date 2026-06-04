import { useEffect, useState } from "react";
import { api } from "@/lib/apiClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Trash2, Settings2 } from "lucide-react";
import { toast } from "sonner";
import { courseImageFor } from "@/pages/student/StudentDashboard";
import { Link } from "react-router-dom";

export default function SubjectsManagement() {
  const [subjects, setSubjects] = useState([]);
  const [trainers, setTrainers] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", code: "", description: "", trainer_id: "" });

  const load = async () => {
    const [s, t] = await Promise.all([api.get("/subjects"), api.get("/users?role=trainer")]);
    setSubjects(s.data);
    setTrainers(t.data);
  };
  useEffect(() => { load().catch(() => {}); }, []);

  const create = async () => {
    if (!form.name || !form.code) return toast.error("Name & code required");
    await api.post("/subjects", { ...form, trainer_id: form.trainer_id || null });
    toast.success("Subject created");
    setForm({ name: "", code: "", description: "", trainer_id: "" });
    setOpen(false);
    load();
  };

  const setTrainer = async (sid, tid) => {
    await api.patch(`/subjects/${sid}`, { trainer_id: tid || null });
    load();
  };
  const remove = async (sid) => {
    if (!confirm("Delete subject?")) return;
    await api.delete(`/subjects/${sid}`);
    load();
  };

  return (
    <div data-testid="subjects-management">
      <div className="flex items-end justify-between mb-6">
        <div>
          <div className="overline">Admin</div>
          <h1 className="font-display text-3xl font-bold tracking-tight mt-2">Subjects</h1>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-[#002FA7] hover:bg-[#002480] text-white" data-testid="add-subject-btn">
              <Plus size={16} className="mr-2" /> Add subject
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Create subject</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label className="overline">Name</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} data-testid="subj-name" /></div>
              <div><Label className="overline">Code</Label><Input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} data-testid="subj-code" /></div>
              <div><Label className="overline">Description</Label><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
              <div>
                <Label className="overline">Trainer</Label>
                <Select value={form.trainer_id} onValueChange={(v) => setForm({ ...form, trainer_id: v })}>
                  <SelectTrigger><SelectValue placeholder="Unassigned" /></SelectTrigger>
                  <SelectContent>
                    {trainers.map((t) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={create} className="w-full bg-[#002FA7] hover:bg-[#002480] text-white" data-testid="create-subject-btn">Create</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {subjects.map((s) => (
          <div key={s.id} className="card-flat overflow-hidden" data-testid={`asubj-${s.code}`}>
            <div className="h-24 bg-slate-900 relative">
              <img src={courseImageFor(s.code)} alt={s.name} className="w-full h-full object-cover opacity-80" />
              <div className="absolute top-3 left-3 px-2 py-0.5 bg-white text-[#002FA7] text-xs font-mono font-semibold">{s.code}</div>
            </div>
            <div className="p-4 space-y-3">
              <div>
                <div className="font-display font-semibold">{s.name}</div>
                <div className="text-xs text-slate-500 mt-1 line-clamp-2">{s.description || "—"}</div>
              </div>
              <div>
                <Label className="overline">Trainer</Label>
                <Select value={s.trainer_id || ""} onValueChange={(v) => setTrainer(s.id, v)}>
                  <SelectTrigger className="mt-1" data-testid={`assign-trainer-${s.code}`}>
                    <SelectValue placeholder="Unassigned" />
                  </SelectTrigger>
                  <SelectContent>
                    {trainers.map((t) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center justify-between gap-2">
                <Link
                  to={`/admin/subjects/${s.id}`}
                  data-testid={`manage-content-${s.code}`}
                  className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 bg-[#002FA7] text-white hover:bg-[#002480]"
                >
                  <Settings2 size={12} /> Manage content
                </Link>
                <button onClick={() => remove(s.id)} className="text-slate-400 hover:text-red-600" data-testid={`del-subj-${s.code}`}><Trash2 size={14} /></button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
