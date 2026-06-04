import { useEffect, useState } from "react";
import { api } from "@/lib/apiClient";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

export default function StudentAssignments() {
  const [assignments, setAssignments] = useState([]);
  const [open, setOpen] = useState(null);
  const [content, setContent] = useState("");
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const load = () => api.get("/assignments").then(({ data }) => setAssignments(data));

  useEffect(() => { load().catch(() => {}); }, []);

  const submit = async (a) => {
    if (!content.trim() && !file) {
      toast.error("Add text or upload a file");
      return;
    }
    setUploading(true);
    try {
      let file_path = "";
      if (file) {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("folder", "submissions");
        const r = await api.post("/upload", fd, { headers: { "Content-Type": "multipart/form-data" } });
        file_path = r.data.path;
      }
      await api.post("/submissions", { assignment_id: a.id, content, file_path });
      toast.success("Submitted!");
      setOpen(null);
      setContent("");
      setFile(null);
      await load();
    } catch (e) {
      toast.error("Submission failed");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div data-testid="student-assignments-page">
      <div className="overline">Coursework</div>
      <h1 className="font-display text-3xl font-bold tracking-tight mt-2 mb-6">Assignments</h1>

      <div className="border border-slate-200">
        {assignments.map((a) => (
          <div key={a.id} className="border-b border-slate-200 last:border-0">
            <div className="flex items-center justify-between px-4 py-3">
              <div>
                <div className="font-medium">{a.title}</div>
                <div className="overline mt-1">Deadline · {new Date(a.deadline).toLocaleString()}</div>
              </div>
              <div className="flex items-center gap-3">
                {a.my_submission ? (
                  a.my_submission.graded ? (
                    <span className="text-xs px-2 py-1 bg-green-50 text-green-700 border border-green-200">
                      Graded · {a.my_submission.marks}/{a.max_marks}
                    </span>
                  ) : (
                    <span className="text-xs px-2 py-1 bg-slate-50 border border-slate-200">Submitted</span>
                  )
                ) : null}
                <Button
                  variant="outline"
                  size="sm"
                  data-testid={`assignment-toggle-${a.id}`}
                  onClick={() => setOpen(open === a.id ? null : a.id)}
                >
                  {open === a.id ? "Close" : a.my_submission ? "Resubmit" : "Submit"}
                </Button>
              </div>
            </div>
            {open === a.id && (
              <div className="bg-slate-50 px-4 py-4 border-t border-slate-200 space-y-3" data-testid={`assignment-form-${a.id}`}>
                <p className="text-sm text-slate-600">{a.description}</p>
                <Textarea
                  data-testid={`assignment-content-${a.id}`}
                  placeholder="Write your answer or notes…"
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  rows={4}
                />
                <Input
                  data-testid={`assignment-file-${a.id}`}
                  type="file"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                />
                <Button
                  data-testid={`assignment-submit-${a.id}`}
                  disabled={uploading}
                  onClick={() => submit(a)}
                  className="bg-[#002FA7] hover:bg-[#002480] text-white"
                >
                  {uploading ? "Uploading…" : "Submit assignment"}
                </Button>
              </div>
            )}
          </div>
        ))}
        {assignments.length === 0 && (
          <div className="px-4 py-8 text-center text-slate-500 text-sm">No assignments.</div>
        )}
      </div>
    </div>
  );
}
