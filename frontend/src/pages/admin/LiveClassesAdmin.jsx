import { useEffect, useState } from "react";
import { api } from "@/lib/apiClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Trash2, ExternalLink, Radio } from "lucide-react";
import { toast } from "sonner";

export default function LiveClassesAdmin() {
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ subject_id: "", title: "", link: "", scheduled_at: "", duration_min: 60 });

  const load = async () => {
    const [c, s] = await Promise.all([api.get("/live-classes"), api.get("/subjects")]);
    setClasses(c.data);
    setSubjects(s.data);
  };
  useEffect(() => { load().catch(() => {}); }, []);

  const create = async () => {
    if (!form.subject_id || !form.title || !form.link || !form.scheduled_at) return toast.error("Fill all fields");
    await api.post("/live-classes", {
      ...form,
      scheduled_at: new Date(form.scheduled_at).toISOString(),
      duration_min: Number(form.duration_min) || 60,
    });
    toast.success("Live class scheduled · students notified");
    setOpen(false);
    setForm({ subject_id: "", title: "", link: "", scheduled_at: "", duration_min: 60 });
    load();
  };
  const remove = async (id) => { if (confirm("Delete?")) { await api.delete(`/live-classes/${id}`); load(); } };

  const sname = Object.fromEntries(subjects.map((s) => [s.id, s.name]));

  return (
    <div data-testid="live-classes-admin">
      <div className="flex items-end justify-between mb-6">
        <div>
          <div className="overline">Admin</div>
          <h1 className="font-display text-3xl font-bold tracking-tight mt-2">Live Classes</h1>
          <p className="text-sm text-slate-500 mt-1">Schedule for any subject. Students get auto-notified.</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-[#002FA7] hover:bg-[#002480] text-white" data-testid="add-live-btn">
              <Plus size={16} className="mr-2" /> Schedule class
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Schedule live class</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div>
                <Label className="overline">Subject</Label>
                <Select value={form.subject_id} onValueChange={(v) => setForm({ ...form, subject_id: v })}>
                  <SelectTrigger data-testid="live-subject"><SelectValue placeholder="Pick subject" /></SelectTrigger>
                  <SelectContent>{subjects.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label className="overline">Title</Label><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} data-testid="live-title-input" /></div>
              <div><Label className="overline">Meet/Zoom Link</Label><Input value={form.link} onChange={(e) => setForm({ ...form, link: e.target.value })} placeholder="https://meet.google.com/…" data-testid="live-link-input" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label className="overline">Schedule</Label><Input type="datetime-local" value={form.scheduled_at} onChange={(e) => setForm({ ...form, scheduled_at: e.target.value })} data-testid="live-time-input" /></div>
                <div><Label className="overline">Duration (min)</Label><Input type="number" value={form.duration_min} onChange={(e) => setForm({ ...form, duration_min: e.target.value })} /></div>
              </div>
              <Button onClick={create} className="w-full bg-[#002FA7] hover:bg-[#002480] text-white" data-testid="create-live-btn">Schedule</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="border border-slate-200">
        {classes.map((c) => (
          <div key={c.id} className="px-4 py-3 border-b last:border-0 border-slate-200 flex items-center justify-between" data-testid={`live-row-${c.id}`}>
            <div>
              <div className="flex items-center gap-2">
                <Radio size={12} className="text-[#FF2400]" />
                <div className="font-medium">{c.title}</div>
              </div>
              <div className="overline mt-1">{sname[c.subject_id] || "Unknown"} · {new Date(c.scheduled_at).toLocaleString()} · {c.duration_min}m</div>
            </div>
            <div className="flex items-center gap-3">
              <a href={c.link} target="_blank" rel="noreferrer" className="text-sm text-[#002FA7] hover:underline inline-flex items-center gap-1">Open <ExternalLink size={12} /></a>
              {c.recording_url && <a href={c.recording_url} target="_blank" rel="noreferrer" className="text-xs px-2 py-0.5 bg-green-50 text-green-700 border border-green-200">Recording</a>}
              <button onClick={() => remove(c.id)} className="text-slate-400 hover:text-red-600"><Trash2 size={14} /></button>
            </div>
          </div>
        ))}
        {classes.length === 0 && <div className="px-4 py-8 text-center text-sm text-slate-500">No live classes scheduled.</div>}
      </div>
    </div>
  );
}
