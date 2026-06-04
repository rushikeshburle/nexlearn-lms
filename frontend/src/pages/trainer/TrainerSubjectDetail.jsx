import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "@/lib/apiClient";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

export default function TrainerSubjectDetail() {
  const { id } = useParams();
  const [subject, setSubject] = useState(null);
  const [materials, setMaterials] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [students, setStudents] = useState([]);
  const [live, setLive] = useState([]);

  // material form
  const [mForm, setMForm] = useState({ title: "", type: "note", content: "" });
  const [mFile, setMFile] = useState(null);

  // assignment form
  const [aForm, setAForm] = useState({ title: "", description: "", deadline: "", max_marks: 100 });

  // live form
  const [lForm, setLForm] = useState({ title: "", link: "", scheduled_at: "", duration_min: 60 });

  // attendance form
  const [attDate, setAttDate] = useState(new Date().toISOString().slice(0, 10));
  const [attMap, setAttMap] = useState({});

  const load = async () => {
    const [s, m, a, u, l] = await Promise.all([
      api.get(`/subjects/${id}`),
      api.get(`/materials?subject_id=${id}`),
      api.get(`/assignments?subject_id=${id}`),
      api.get(`/users?role=student`),
      api.get(`/live-classes?subject_id=${id}`),
    ]);
    setSubject(s.data);
    setMaterials(m.data);
    setAssignments(a.data);
    setStudents(u.data.filter((u) => u.subject_ids?.includes(id)));
    setLive(l.data);
  };

  useEffect(() => { load().catch(() => {}); }, [id]);

  const addMaterial = async () => {
    if (!mForm.title) return toast.error("Title required");
    let file_path = "";
    if (mFile) {
      const fd = new FormData();
      fd.append("file", mFile);
      fd.append("folder", "materials");
      const r = await api.post("/upload", fd, { headers: { "Content-Type": "multipart/form-data" } });
      file_path = r.data.path;
    }
    await api.post("/materials", { subject_id: id, ...mForm, file_path });
    toast.success("Material added");
    setMForm({ title: "", type: "note", content: "" });
    setMFile(null);
    load();
  };

  const delMaterial = async (mid) => { await api.delete(`/materials/${mid}`); load(); };

  const addAssignment = async () => {
    if (!aForm.title || !aForm.deadline) return toast.error("Title & deadline required");
    await api.post("/assignments", {
      subject_id: id,
      ...aForm,
      deadline: new Date(aForm.deadline).toISOString(),
      max_marks: Number(aForm.max_marks) || 100,
    });
    toast.success("Assignment created");
    setAForm({ title: "", description: "", deadline: "", max_marks: 100 });
    load();
  };

  const delAssignment = async (aid) => { await api.delete(`/assignments/${aid}`); load(); };

  const addLive = async () => {
    if (!lForm.title || !lForm.link || !lForm.scheduled_at) return toast.error("Fill all fields");
    await api.post("/live-classes", {
      subject_id: id,
      ...lForm,
      scheduled_at: new Date(lForm.scheduled_at).toISOString(),
      duration_min: Number(lForm.duration_min) || 60,
    });
    toast.success("Live class scheduled");
    setLForm({ title: "", link: "", scheduled_at: "", duration_min: 60 });
    load();
  };

  const saveAttendance = async () => {
    const records = students.map((st) => ({ student_id: st.id, status: attMap[st.id] || "present" }));
    await api.post("/attendance", { subject_id: id, date: attDate, records });
    toast.success(`Attendance saved for ${attDate}`);
  };

  if (!subject) return <div className="text-slate-400">Loading…</div>;

  return (
    <div className="space-y-6" data-testid="trainer-subject-detail">
      <Link to="/trainer/subjects" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-[#002FA7]">
        <ArrowLeft size={14} /> Back
      </Link>

      <div>
        <div className="overline">{subject.code}</div>
        <h1 className="font-display text-3xl font-bold tracking-tight mt-1">{subject.name}</h1>
        <p className="text-sm text-slate-500 mt-1">{subject.description}</p>
      </div>

      <Tabs defaultValue="materials">
        <TabsList className="bg-slate-100 h-auto p-1">
          <TabsTrigger value="materials" data-testid="t-tab-materials">Materials</TabsTrigger>
          <TabsTrigger value="assignments" data-testid="t-tab-assignments">Assignments</TabsTrigger>
          <TabsTrigger value="attendance" data-testid="t-tab-attendance">Attendance</TabsTrigger>
          <TabsTrigger value="live" data-testid="t-tab-live">Live Classes</TabsTrigger>
        </TabsList>

        {/* Materials */}
        <TabsContent value="materials" className="mt-6 space-y-6">
          <div className="card-flat p-5 space-y-3">
            <div className="overline">Add material</div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Input placeholder="Title" value={mForm.title} onChange={(e) => setMForm({ ...mForm, title: e.target.value })} data-testid="material-title" />
              <Select value={mForm.type} onValueChange={(v) => setMForm({ ...mForm, type: v })}>
                <SelectTrigger data-testid="material-type"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="note">Note (text)</SelectItem>
                  <SelectItem value="pdf">PDF (upload)</SelectItem>
                  <SelectItem value="video">Video (link)</SelectItem>
                  <SelectItem value="link">Other link</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {(mForm.type === "note") && (
              <Textarea placeholder="Note content" value={mForm.content} onChange={(e) => setMForm({ ...mForm, content: e.target.value })} rows={4} data-testid="material-content" />
            )}
            {(mForm.type === "video" || mForm.type === "link") && (
              <Input placeholder="https://…" value={mForm.content} onChange={(e) => setMForm({ ...mForm, content: e.target.value })} data-testid="material-link" />
            )}
            {mForm.type === "pdf" && (
              <Input type="file" accept=".pdf" onChange={(e) => setMFile(e.target.files?.[0] || null)} data-testid="material-file" />
            )}
            <Button onClick={addMaterial} className="bg-[#002FA7] hover:bg-[#002480] text-white" data-testid="material-add-btn">
              <Plus size={14} className="mr-1.5" /> Add material
            </Button>
          </div>

          <div className="border border-slate-200">
            {materials.map((m) => (
              <div key={m.id} className="flex items-center justify-between px-4 py-3 border-b last:border-0 border-slate-200">
                <div>
                  <div className="font-medium text-sm">{m.title}</div>
                  <div className="overline mt-0.5">{m.type}</div>
                </div>
                <button onClick={() => delMaterial(m.id)} className="text-slate-400 hover:text-red-600" data-testid={`del-material-${m.id}`}><Trash2 size={14} /></button>
              </div>
            ))}
            {materials.length === 0 && <div className="px-4 py-6 text-center text-sm text-slate-500">No materials yet.</div>}
          </div>
        </TabsContent>

        {/* Assignments */}
        <TabsContent value="assignments" className="mt-6 space-y-6">
          <div className="card-flat p-5 space-y-3">
            <div className="overline">Create assignment</div>
            <Input placeholder="Title" value={aForm.title} onChange={(e) => setAForm({ ...aForm, title: e.target.value })} data-testid="assn-title" />
            <Textarea placeholder="Description" value={aForm.description} onChange={(e) => setAForm({ ...aForm, description: e.target.value })} rows={3} data-testid="assn-desc" />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="overline">Deadline</Label>
                <Input type="datetime-local" value={aForm.deadline} onChange={(e) => setAForm({ ...aForm, deadline: e.target.value })} data-testid="assn-deadline" />
              </div>
              <div>
                <Label className="overline">Max marks</Label>
                <Input type="number" value={aForm.max_marks} onChange={(e) => setAForm({ ...aForm, max_marks: e.target.value })} data-testid="assn-marks" />
              </div>
            </div>
            <Button onClick={addAssignment} className="bg-[#002FA7] hover:bg-[#002480] text-white" data-testid="assn-create-btn">
              <Plus size={14} className="mr-1.5" /> Create assignment
            </Button>
          </div>

          {assignments.map((a) => (
            <AssignmentRow key={a.id} assignment={a} onDelete={() => delAssignment(a.id)} onChange={load} />
          ))}
          {assignments.length === 0 && (
            <div className="border border-dashed border-slate-300 p-8 text-center text-slate-500">No assignments.</div>
          )}
        </TabsContent>

        {/* Attendance */}
        <TabsContent value="attendance" className="mt-6 space-y-4">
          <div className="card-flat p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="overline">Mark attendance</div>
                <div className="text-sm text-slate-500">Date: {attDate}</div>
              </div>
              <Input type="date" value={attDate} onChange={(e) => setAttDate(e.target.value)} className="w-44" data-testid="attendance-date" />
            </div>
            <div className="border border-slate-200">
              {students.map((st) => (
                <div key={st.id} className="flex items-center justify-between px-4 py-2 border-b last:border-0 border-slate-200">
                  <div>
                    <div className="font-medium text-sm">{st.name}</div>
                    <div className="overline">{st.student_id || st.email}</div>
                  </div>
                  <div className="flex gap-2">
                    {["present", "absent", "late"].map((s) => (
                      <button
                        key={s}
                        data-testid={`att-${st.id}-${s}`}
                        onClick={() => setAttMap({ ...attMap, [st.id]: s })}
                        className={`text-xs px-2 py-1 border ${
                          (attMap[st.id] || "present") === s
                            ? (s === "present" ? "bg-green-50 border-green-300 text-green-700" : s === "absent" ? "bg-red-50 border-red-300 text-red-700" : "bg-amber-50 border-amber-300 text-amber-700")
                            : "bg-white border-slate-200 text-slate-500"
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              {students.length === 0 && <div className="px-4 py-6 text-center text-sm text-slate-500">No students enrolled.</div>}
            </div>
            <Button onClick={saveAttendance} disabled={students.length === 0} className="mt-4 bg-[#002FA7] hover:bg-[#002480] text-white" data-testid="att-save-btn">
              Save attendance
            </Button>
          </div>
        </TabsContent>

        {/* Live */}
        <TabsContent value="live" className="mt-6 space-y-4">
          <div className="card-flat p-5 space-y-3">
            <div className="overline">Schedule live class</div>
            <Input placeholder="Title" value={lForm.title} onChange={(e) => setLForm({ ...lForm, title: e.target.value })} data-testid="live-title" />
            <Input placeholder="Zoom/Meet link" value={lForm.link} onChange={(e) => setLForm({ ...lForm, link: e.target.value })} data-testid="live-link" />
            <div className="grid grid-cols-2 gap-3">
              <Input type="datetime-local" value={lForm.scheduled_at} onChange={(e) => setLForm({ ...lForm, scheduled_at: e.target.value })} data-testid="live-time" />
              <Input type="number" placeholder="Duration (min)" value={lForm.duration_min} onChange={(e) => setLForm({ ...lForm, duration_min: e.target.value })} data-testid="live-duration" />
            </div>
            <Button onClick={addLive} className="bg-[#002FA7] hover:bg-[#002480] text-white" data-testid="live-create-btn">Schedule</Button>
          </div>
          {live.map((c) => (
            <div key={c.id} className="card-flat p-4 space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium">{c.title}</div>
                  <div className="overline mt-0.5">{new Date(c.scheduled_at).toLocaleString()} · {c.duration_min}m</div>
                </div>
                <a href={c.link} target="_blank" rel="noreferrer" className="text-sm text-[#002FA7] hover:underline">Open link →</a>
              </div>
              <RecordingAttacher liveClass={c} onAttached={load} />
            </div>
          ))}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function RecordingAttacher({ liveClass, onAttached }) {
  const [url, setUrl] = useState(liveClass.recording_url || "");
  const [saving, setSaving] = useState(false);
  const save = async () => {
    if (!url) return toast.error("Paste recording URL first");
    setSaving(true);
    try {
      await api.post(`/live-classes/${liveClass.id}/recording`, { recording_url: url });
      toast.success("Recording attached + saved as video material");
      onAttached?.();
    } catch {
      toast.error("Failed");
    } finally { setSaving(false); }
  };
  return (
    <div className="flex items-center gap-2 border-t border-slate-200 pt-2" data-testid={`recording-${liveClass.id}`}>
      <Input
        placeholder="Recording URL (Google Drive / Zoom Cloud / YouTube)"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        className="text-xs"
        data-testid={`recording-url-${liveClass.id}`}
      />
      <Button size="sm" onClick={save} disabled={saving} className="bg-[#002FA7] hover:bg-[#002480] text-white whitespace-nowrap" data-testid={`recording-save-${liveClass.id}`}>
        {saving ? "Saving…" : liveClass.recording_url ? "Update" : "Attach"}
      </Button>
    </div>
  );
}

function AssignmentRow({ assignment, onDelete, onChange }) {  const [open, setOpen] = useState(false);
  const [subs, setSubs] = useState([]);

  const load = async () => {
    const { data } = await api.get(`/submissions?assignment_id=${assignment.id}`);
    setSubs(data);
  };
  useEffect(() => { if (open) load(); }, [open]);

  const grade = async (s, marks, feedback) => {
    await api.post(`/submissions/${s.id}/grade`, { marks: Number(marks) || 0, feedback: feedback || "" });
    toast.success("Graded");
    load();
    onChange?.();
  };

  return (
    <div className="card-flat" data-testid={`assn-row-${assignment.id}`}>
      <div className="flex items-center justify-between px-4 py-3">
        <div>
          <div className="font-medium">{assignment.title}</div>
          <div className="overline mt-0.5">Deadline · {new Date(assignment.deadline).toLocaleString()} · {assignment.max_marks} marks</div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setOpen(!open)} data-testid={`assn-toggle-${assignment.id}`}>
            {open ? "Hide" : "Submissions"}
          </Button>
          <button onClick={onDelete} className="text-slate-400 hover:text-red-600"><Trash2 size={14} /></button>
        </div>
      </div>
      {open && (
        <div className="border-t border-slate-200 bg-slate-50 p-4 space-y-2">
          {subs.length === 0 && <div className="text-sm text-slate-500">No submissions yet.</div>}
          {subs.map((s) => <SubmissionRow key={s.id} sub={s} onGrade={grade} maxMarks={assignment.max_marks} />)}
        </div>
      )}
    </div>
  );
}

function SubmissionRow({ sub, onGrade, maxMarks }) {
  const [marks, setMarks] = useState(sub.marks ?? "");
  const [feedback, setFeedback] = useState(sub.feedback || "");
  return (
    <div className="bg-white border border-slate-200 p-3" data-testid={`sub-${sub.id}`}>
      <div className="flex items-center justify-between">
        <div>
          <div className="font-medium text-sm">{sub.student_name}</div>
          <div className="overline">{new Date(sub.submitted_at).toLocaleString()}</div>
        </div>
        {sub.graded && (
          <span className="text-xs px-2 py-0.5 bg-green-50 text-green-700 border border-green-200">
            Graded · {sub.marks}/{maxMarks}
          </span>
        )}
      </div>
      {sub.content && <div className="text-sm mt-2 text-slate-700 whitespace-pre-line">{sub.content}</div>}
      {sub.file_path && (
        <a href={`${process.env.REACT_APP_BACKEND_URL}/api/files/${sub.file_path}`} target="_blank" rel="noreferrer" className="text-xs text-[#002FA7] hover:underline mt-1 inline-block">Open attachment</a>
      )}
      <div className="mt-3 flex items-center gap-2">
        <Input className="w-24" placeholder="Marks" value={marks} onChange={(e) => setMarks(e.target.value)} data-testid={`grade-marks-${sub.id}`} />
        <Input placeholder="Feedback" value={feedback} onChange={(e) => setFeedback(e.target.value)} data-testid={`grade-feedback-${sub.id}`} />
        <Button size="sm" onClick={() => onGrade(sub, marks, feedback)} className="bg-[#002FA7] hover:bg-[#002480] text-white" data-testid={`grade-btn-${sub.id}`}>
          Save
        </Button>
      </div>
    </div>
  );
}
