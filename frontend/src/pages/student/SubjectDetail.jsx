import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "@/lib/apiClient";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { FileText, Video, BookOpen, Link as LinkIcon, ExternalLink, ArrowLeft } from "lucide-react";
import { courseImageFor } from "./StudentDashboard";

export default function SubjectDetail() {
  const { id } = useParams();
  const [subject, setSubject] = useState(null);
  const [materials, setMaterials] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [live, setLive] = useState([]);

  useEffect(() => {
    (async () => {
      const [s, m, a, l] = await Promise.all([
        api.get(`/subjects/${id}`),
        api.get(`/materials?subject_id=${id}`),
        api.get(`/assignments?subject_id=${id}`),
        api.get(`/live-classes?subject_id=${id}`),
      ]);
      setSubject(s.data);
      setMaterials(m.data);
      setAssignments(a.data);
      setLive(l.data);
    })().catch(() => {});
  }, [id]);

  if (!subject) return <div className="text-slate-400">Loading…</div>;

  const notes = materials.filter((m) => m.type === "note");
  const pdfs = materials.filter((m) => m.type === "pdf");
  const videos = materials.filter((m) => m.type === "video" || m.type === "link");

  return (
    <div className="space-y-6" data-testid="subject-detail">
      <Link to="/student/subjects" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-[#002FA7]">
        <ArrowLeft size={14} /> Back to subjects
      </Link>

      <div className="card-flat overflow-hidden">
        <div className="h-40 bg-slate-900 relative">
          <img src={courseImageFor(subject.code)} alt={subject.name} className="w-full h-full object-cover opacity-70" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
          <div className="absolute bottom-4 left-6 text-white">
            <div className="overline text-white/80">{subject.code}</div>
            <h1 className="font-display text-3xl font-bold tracking-tight">{subject.name}</h1>
          </div>
        </div>
        <div className="p-5 flex items-center justify-between">
          <div className="text-sm text-slate-600">{subject.description || "—"}</div>
          <div className="overline">Trainer · {subject.trainer_name}</div>
        </div>
      </div>

      <Tabs defaultValue="notes" className="w-full">
        <TabsList data-testid="subject-tabs" className="bg-slate-100 h-auto p-1 rounded-md">
          <TabsTrigger value="notes" data-testid="tab-notes" className="data-[state=active]:bg-white">Notes</TabsTrigger>
          <TabsTrigger value="pdfs" data-testid="tab-pdfs" className="data-[state=active]:bg-white">PDFs</TabsTrigger>
          <TabsTrigger value="videos" data-testid="tab-videos" className="data-[state=active]:bg-white">Recorded Videos</TabsTrigger>
          <TabsTrigger value="assignments" data-testid="tab-assignments" className="data-[state=active]:bg-white">Assignments</TabsTrigger>
          <TabsTrigger value="live" data-testid="tab-live" className="data-[state=active]:bg-white">Live Classes</TabsTrigger>
        </TabsList>

        <TabsContent value="notes" className="mt-6">
          {notes.length === 0 ? <Empty>No notes posted yet.</Empty> : notes.map((n) => (
            <MaterialRow key={n.id} item={n} icon={BookOpen} />
          ))}
        </TabsContent>

        <TabsContent value="pdfs" className="mt-6">
          {pdfs.length === 0 ? <Empty>No PDFs uploaded.</Empty> : pdfs.map((p) => (
            <MaterialRow key={p.id} item={p} icon={FileText} downloadable />
          ))}
        </TabsContent>

        <TabsContent value="videos" className="mt-6">
          {videos.length === 0 ? <Empty>No videos available.</Empty> : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {videos.map((v) => (
                <a key={v.id} href={v.content} target="_blank" rel="noreferrer"
                   className="card-flat p-4 flex gap-3 items-start group" data-testid={`video-${v.id}`}>
                  <div className="w-10 h-10 bg-[#FF2400]/10 text-[#FF2400] grid place-items-center"><Video size={18}/></div>
                  <div className="flex-1">
                    <div className="font-medium">{v.title}</div>
                    <div className="overline mt-1">Recorded · {new Date(v.created_at).toLocaleDateString()}</div>
                  </div>
                  <ExternalLink size={14} className="text-slate-400 group-hover:text-slate-700" />
                </a>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="assignments" className="mt-6">
          {assignments.length === 0 ? <Empty>No assignments.</Empty> : (
            <div className="border border-slate-200">
              {assignments.map((a) => (
                <div key={a.id} className="flex items-center justify-between px-4 py-3 border-b last:border-0 border-slate-200">
                  <div>
                    <div className="font-medium text-sm">{a.title}</div>
                    <div className="overline mt-1">
                      Deadline: {new Date(a.deadline).toLocaleString()} · {a.max_marks} marks
                    </div>
                  </div>
                  <div className="text-xs">
                    {a.my_submission ? (
                      a.my_submission.graded ? (
                        <span className="px-2 py-1 bg-green-50 text-green-700 border border-green-200">{a.my_submission.marks}/{a.max_marks}</span>
                      ) : <span className="px-2 py-1 bg-slate-50 border border-slate-200">Submitted</span>
                    ) : (
                      <Link to="/student/assignments" className="text-[#002FA7] underline">Submit</Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="live" className="mt-6">
          {live.length === 0 ? <Empty>No live classes scheduled.</Empty> : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {live.map((c) => (
                <div key={c.id} className="card-flat p-5" data-testid={`live-${c.id}`}>
                  <div className="overline">{new Date(c.scheduled_at).toLocaleString()}</div>
                  <div className="font-display text-lg font-semibold mt-1">{c.title}</div>
                  <div className="text-xs text-slate-500">Duration · {c.duration_min} min</div>
                  <a href={c.link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 mt-4 px-4 py-2 bg-[#002FA7] text-white text-sm hover:bg-[#002480] transition-colors duration-200">
                    Join class <LinkIcon size={14} />
                  </a>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Empty({ children }) {
  return <div className="border border-dashed border-slate-300 p-8 text-center text-slate-500">{children}</div>;
}

function MaterialRow({ item, icon: Icon, downloadable }) {
  return (
    <div className="flex items-center gap-3 border-b border-slate-200 last:border-0 px-4 py-3" data-testid={`material-${item.id}`}>
      <div className="w-10 h-10 bg-[#002FA7]/10 text-[#002FA7] grid place-items-center"><Icon size={18} /></div>
      <div className="flex-1">
        <div className="font-medium">{item.title}</div>
        {item.content && <div className="text-sm text-slate-500 mt-1 whitespace-pre-line">{item.content}</div>}
      </div>
      {downloadable && item.file_path && (
        <a
          href={`${process.env.REACT_APP_BACKEND_URL}/api/files/${item.file_path}`}
          target="_blank" rel="noreferrer"
          className="text-sm text-[#002FA7] hover:underline"
        >Open</a>
      )}
    </div>
  );
}
