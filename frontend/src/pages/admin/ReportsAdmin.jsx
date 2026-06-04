import { useEffect, useState } from "react";
import { api, API } from "@/lib/apiClient";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Download, FileText, BarChart3 } from "lucide-react";
import { toast } from "sonner";

export default function ReportsAdmin() {
  return (
    <div data-testid="reports-admin" className="space-y-6">
      <div>
        <div className="overline">Admin · Reports</div>
        <h1 className="font-display text-3xl font-bold tracking-tight mt-2">Reports & Analytics</h1>
      </div>

      <Tabs defaultValue="monthly">
        <TabsList className="bg-slate-100 h-auto p-1">
          <TabsTrigger value="monthly" data-testid="r-tab-monthly">Monthly Attendance</TabsTrigger>
          <TabsTrigger value="batch" data-testid="r-tab-batch">Batch Analytics</TabsTrigger>
          <TabsTrigger value="card" data-testid="r-tab-card">Student Report Card</TabsTrigger>
        </TabsList>

        <TabsContent value="monthly" className="mt-6"><MonthlyAttendance /></TabsContent>
        <TabsContent value="batch" className="mt-6"><BatchAnalytics /></TabsContent>
        <TabsContent value="card" className="mt-6"><StudentReportCard /></TabsContent>
      </Tabs>
    </div>
  );
}

function MonthlyAttendance() {
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/reports/attendance-monthly?month=${month}`);
      setData(data);
    } finally { setLoading(false); }
  };
  useEffect(() => { load().catch(() => {}); }, []);

  return (
    <div className="space-y-4" data-testid="monthly-attendance">
      <div className="flex items-end gap-3">
        <div>
          <Label className="overline">Month</Label>
          <Input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="w-44 mt-1" data-testid="month-input" />
        </div>
        <Button onClick={load} disabled={loading} className="bg-[#002FA7] hover:bg-[#002480] text-white" data-testid="load-monthly">
          {loading ? "Loading…" : "Load report"}
        </Button>
      </div>

      {data && (
        <div className="border border-slate-200">
          <div className="grid grid-cols-12 px-4 py-2 bg-slate-50 border-b border-slate-200 overline">
            <div className="col-span-3">Subject</div>
            <div className="col-span-3">Student</div>
            <div className="col-span-2">ID</div>
            <div className="col-span-2">Present / Total</div>
            <div className="col-span-2 text-right">%</div>
          </div>
          {data.rows.map((r) => (
            <div key={`${r.subject_id}-${r.student_id}`} className="grid grid-cols-12 px-4 py-2 border-b last:border-0 border-slate-200 text-sm" data-testid={`mrow-${r.student_id}-${r.subject_id}`}>
              <div className="col-span-3">{r.subject_name}</div>
              <div className="col-span-3 font-medium">{r.student_name}</div>
              <div className="col-span-2 font-mono text-xs text-slate-500">{r.student_code}</div>
              <div className="col-span-2">{r.present} / {r.total}</div>
              <div className="col-span-2 text-right">
                <span className={`text-xs px-2 py-0.5 ${r.percentage >= 75 ? "bg-green-50 text-green-700 border border-green-200" : r.percentage >= 50 ? "bg-amber-50 text-amber-700 border border-amber-200" : "bg-red-50 text-red-700 border border-red-200"}`}>{r.percentage}%</span>
              </div>
            </div>
          ))}
          {data.rows.length === 0 && <div className="px-4 py-6 text-center text-sm text-slate-500">No attendance records for {data.month}.</div>}
        </div>
      )}
    </div>
  );
}

function BatchAnalytics() {
  const [batches, setBatches] = useState([]);
  const [selected, setSelected] = useState("");
  const [report, setReport] = useState(null);

  useEffect(() => {
    api.get("/batches").then(({ data }) => setBatches(data));
  }, []);

  const load = async (id) => {
    if (!id) return;
    const { data } = await api.get(`/reports/batch-analytics/${id}`);
    setReport(data);
  };

  return (
    <div className="space-y-4" data-testid="batch-analytics">
      <div className="flex items-end gap-3">
        <div className="w-72">
          <Label className="overline">Batch</Label>
          <Select value={selected} onValueChange={(v) => { setSelected(v); load(v); }}>
            <SelectTrigger className="mt-1" data-testid="batch-select"><SelectValue placeholder="Pick a batch" /></SelectTrigger>
            <SelectContent>
              {batches.map((b) => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      {report && (
        <>
          <div className="grid grid-cols-4 gap-4">
            <Stat label="Students" value={report.summary.students} />
            <Stat label="Avg Attendance" value={`${report.summary.avg_attendance}%`} />
            <Stat label="Avg Assignment" value={report.summary.avg_assignment} />
            <Stat label="Avg Exam" value={`${report.summary.avg_exam}%`} />
          </div>
          <div className="border border-slate-200">
            <div className="grid grid-cols-12 px-4 py-2 bg-slate-50 border-b border-slate-200 overline">
              <div className="col-span-3">Student</div>
              <div className="col-span-2">ID</div>
              <div className="col-span-2">Attendance</div>
              <div className="col-span-2">Assignments</div>
              <div className="col-span-3">Exams</div>
            </div>
            {report.rows.map((r) => (
              <div key={r.student_id} className="grid grid-cols-12 px-4 py-2 border-b last:border-0 border-slate-200 text-sm" data-testid={`brow-${r.student_id}`}>
                <div className="col-span-3 font-medium">{r.name}</div>
                <div className="col-span-2 font-mono text-xs text-slate-500">{r.student_code}</div>
                <div className="col-span-2">{r.attendance_pct}%</div>
                <div className="col-span-2">{r.assignments_submitted} subs · avg {r.avg_assignment_score}</div>
                <div className="col-span-3">{r.exams_taken} taken · avg {r.avg_exam_score}%</div>
              </div>
            ))}
            {report.rows.length === 0 && <div className="px-4 py-6 text-center text-sm text-slate-500">No data for this batch.</div>}
          </div>
        </>
      )}
    </div>
  );
}

function StudentReportCard() {
  const [students, setStudents] = useState([]);
  const [selected, setSelected] = useState("");
  useEffect(() => { api.get("/users?role=student").then(({ data }) => setStudents(data)); }, []);

  const download = async () => {
    if (!selected) return toast.error("Pick a student");
    const token = localStorage.getItem("nl_token");
    const url = `${API}/reports/student-card/${selected}`;
    try {
      const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
      const blob = await res.blob();
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `nexlearn-report.pdf`;
      link.click();
      toast.success("Report downloaded");
    } catch {
      toast.error("Download failed");
    }
  };

  return (
    <div className="space-y-4" data-testid="report-card">
      <div className="flex items-end gap-3">
        <div className="w-72">
          <Label className="overline">Student</Label>
          <Select value={selected} onValueChange={setSelected}>
            <SelectTrigger className="mt-1" data-testid="card-student-select"><SelectValue placeholder="Pick a student" /></SelectTrigger>
            <SelectContent>
              {students.map((s) => <SelectItem key={s.id} value={s.id}>{s.name} · {s.student_id}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <Button onClick={download} className="bg-[#002FA7] hover:bg-[#002480] text-white" data-testid="download-card-btn">
          <Download size={14} className="mr-1.5" /> Download PDF
        </Button>
      </div>
      <div className="card-flat p-5 flex gap-3 items-start">
        <FileText size={20} className="text-[#002FA7] mt-1" />
        <div className="text-sm text-slate-600">
          Generates a PDF with subject-wise attendance %, assignments graded, and average exam score for the selected student. Great for parent-teacher meetings and placement portfolios.
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="card-flat p-4">
      <div className="overline flex items-center justify-between">
        <span>{label}</span>
        <BarChart3 size={12} className="text-[#002FA7]" />
      </div>
      <div className="font-display text-2xl font-bold mt-2">{value}</div>
    </div>
  );
}
