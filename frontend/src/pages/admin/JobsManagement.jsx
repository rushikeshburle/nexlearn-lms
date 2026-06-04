import { useEffect, useState } from "react";
import { api } from "@/lib/apiClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Trash2, Briefcase } from "lucide-react";
import { toast } from "sonner";

export default function JobsManagement() {
  const [jobs, setJobs] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    title: "", company: "", location: "", type: "job", description: "", salary: "", apply_link: "", deadline: "",
  });

  const load = () => api.get("/jobs").then(({ data }) => setJobs(data));
  useEffect(() => { load().catch(() => {}); }, []);

  const create = async () => {
    if (!form.title || !form.company) return toast.error("Title & company required");
    const payload = { ...form, deadline: form.deadline ? new Date(form.deadline).toISOString() : "" };
    await api.post("/jobs", payload);
    toast.success("Job posted");
    setOpen(false);
    setForm({ title: "", company: "", location: "", type: "job", description: "", salary: "", apply_link: "", deadline: "" });
    load();
  };
  const remove = async (id) => { if (confirm("Delete?")) { await api.delete(`/jobs/${id}`); load(); } };

  return (
    <div data-testid="jobs-management">
      <div className="flex items-end justify-between mb-6">
        <div>
          <div className="overline">Admin · Placement Cell</div>
          <h1 className="font-display text-3xl font-bold tracking-tight mt-2">Jobs & Internships</h1>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-[#002FA7] hover:bg-[#002480] text-white" data-testid="add-job-btn">
              <Plus size={16} className="mr-2" /> Post opening
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Post job / internship</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div><Label className="overline">Title</Label><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} data-testid="job-title" /></div>
                <div><Label className="overline">Company</Label><Input value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} data-testid="job-company" /></div>
                <div><Label className="overline">Location</Label><Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></div>
                <div>
                  <Label className="overline">Type</Label>
                  <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="job">Job</SelectItem>
                      <SelectItem value="internship">Internship</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div><Label className="overline">Salary / Stipend</Label><Input value={form.salary} onChange={(e) => setForm({ ...form, salary: e.target.value })} /></div>
                <div><Label className="overline">Deadline</Label><Input type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} /></div>
              </div>
              <div><Label className="overline">Apply link (optional)</Label><Input value={form.apply_link} onChange={(e) => setForm({ ...form, apply_link: e.target.value })} /></div>
              <div><Label className="overline">Description</Label><Textarea rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} data-testid="job-desc" /></div>
              <Button onClick={create} className="w-full bg-[#002FA7] hover:bg-[#002480] text-white" data-testid="create-job-btn">Post</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {jobs.map((j) => (
          <div key={j.id} className="card-flat p-5" data-testid={`ajob-${j.id}`}>
            <div className="flex items-center justify-between">
              <span className="text-xs px-2 py-0.5 bg-blue-50 text-blue-700 border border-blue-200">{j.type}</span>
              <button onClick={() => remove(j.id)} className="text-slate-400 hover:text-red-600"><Trash2 size={14} /></button>
            </div>
            <div className="font-display font-semibold text-lg mt-3"><Briefcase size={14} className="inline mr-1" />{j.title}</div>
            <div className="text-sm text-slate-500">{j.company} · {j.location}</div>
            <p className="text-sm text-slate-600 mt-3 line-clamp-3">{j.description}</p>
          </div>
        ))}
        {jobs.length === 0 && <div className="col-span-full border border-dashed border-slate-300 p-8 text-center text-slate-500">No jobs posted.</div>}
      </div>
    </div>
  );
}
