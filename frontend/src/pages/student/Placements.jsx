import { useEffect, useState } from "react";
import { api } from "@/lib/apiClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Briefcase, MapPin, Building2 } from "lucide-react";
import { toast } from "sonner";

export default function Placements() {
  const [jobs, setJobs] = useState([]);
  const [open, setOpen] = useState(null);
  const [note, setNote] = useState("");
  const [resume, setResume] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [appliedJobIds, setAppliedJobIds] = useState(new Set());

  const load = async () => {
    const [j, a] = await Promise.all([api.get("/jobs"), api.get("/applications")]);
    setJobs(j.data);
    setAppliedJobIds(new Set(a.data.map((x) => x.job_id)));
  };

  useEffect(() => { load().catch(() => {}); }, []);

  const apply = async (job) => {
    setSubmitting(true);
    try {
      let resume_path = "";
      if (resume) {
        const fd = new FormData();
        fd.append("file", resume);
        fd.append("folder", "resumes");
        const r = await api.post("/upload", fd, { headers: { "Content-Type": "multipart/form-data" } });
        resume_path = r.data.path;
      }
      await api.post("/applications", { job_id: job.id, cover_note: note, resume_path });
      toast.success("Applied successfully");
      setOpen(null);
      setNote("");
      setResume(null);
      await load();
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Failed to apply");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div data-testid="placements-page">
      <div className="overline">Placement Cell</div>
      <h1 className="font-display text-3xl font-bold tracking-tight mt-2 mb-6">Jobs & Internships</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {jobs.map((j) => {
          const applied = appliedJobIds.has(j.id);
          return (
            <div key={j.id} className="card-flat p-5" data-testid={`job-card-${j.id}`}>
              <div className="flex items-center justify-between">
                <span className={`text-xs px-2 py-0.5 ${j.type === "internship" ? "bg-amber-50 text-amber-700 border border-amber-200" : "bg-blue-50 text-blue-700 border border-blue-200"}`}>
                  {j.type === "internship" ? "Internship" : "Job"}
                </span>
                {j.salary && <span className="overline">{j.salary}</span>}
              </div>
              <h3 className="font-display text-lg font-semibold mt-3">{j.title}</h3>
              <div className="text-sm text-slate-500 mt-1 flex items-center gap-3">
                <span className="inline-flex items-center gap-1"><Building2 size={12} /> {j.company}</span>
                <span className="inline-flex items-center gap-1"><MapPin size={12} /> {j.location}</span>
              </div>
              <p className="text-sm text-slate-600 mt-3 line-clamp-3">{j.description}</p>
              <div className="mt-4 flex items-center justify-between">
                <div className="overline">
                  {j.deadline ? `Apply by ${new Date(j.deadline).toLocaleDateString()}` : "Rolling"}
                </div>
                {applied ? (
                  <span className="text-xs px-2 py-1 bg-green-50 text-green-700 border border-green-200">Applied</span>
                ) : (
                  <Button
                    size="sm"
                    data-testid={`job-apply-${j.id}`}
                    onClick={() => setOpen(open === j.id ? null : j.id)}
                    className="bg-[#002FA7] hover:bg-[#002480] text-white"
                  >
                    <Briefcase size={14} className="mr-1.5" /> Apply
                  </Button>
                )}
              </div>
              {open === j.id && !applied && (
                <div className="mt-4 border-t border-slate-200 pt-4 space-y-3" data-testid={`apply-form-${j.id}`}>
                  <Textarea placeholder="Why are you a good fit?" value={note} onChange={(e) => setNote(e.target.value)} rows={3} />
                  <Input type="file" accept=".pdf,.doc,.docx" onChange={(e) => setResume(e.target.files?.[0] || null)} />
                  <Button onClick={() => apply(j)} disabled={submitting} className="bg-[#002FA7] hover:bg-[#002480] text-white">
                    {submitting ? "Submitting…" : "Send application"}
                  </Button>
                </div>
              )}
            </div>
          );
        })}
        {jobs.length === 0 && (
          <div className="col-span-full border border-dashed border-slate-300 p-8 text-center text-slate-500">No openings posted yet.</div>
        )}
      </div>
    </div>
  );
}
