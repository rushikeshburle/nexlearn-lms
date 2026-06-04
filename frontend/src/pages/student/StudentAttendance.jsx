import { useEffect, useState } from "react";
import { api, API } from "@/lib/apiClient";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";

export default function StudentAttendance() {
  const { user } = useAuth();
  const [summary, setSummary] = useState([]);
  const [records, setRecords] = useState([]);

  useEffect(() => {
    api.get("/attendance/summary").then(({ data }) => setSummary(data));
    api.get("/attendance").then(({ data }) => setRecords(data));
  }, []);

  const downloadReport = async () => {
    const token = localStorage.getItem("nl_token");
    try {
      const res = await fetch(`${API}/reports/student-card/${user.id}`, { headers: { Authorization: `Bearer ${token}` } });
      const blob = await res.blob();
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `nexlearn-report-${user.student_id || user.id}.pdf`;
      link.click();
      toast.success("Report downloaded");
    } catch {
      toast.error("Download failed");
    }
  };

  return (
    <div data-testid="student-attendance-page" className="space-y-8">
      <div className="flex items-end justify-between">
        <div>
          <div className="overline">Attendance</div>
          <h1 className="font-display text-3xl font-bold tracking-tight mt-2">My Attendance</h1>
        </div>
        <Button onClick={downloadReport} className="bg-[#002FA7] hover:bg-[#002480] text-white" data-testid="download-my-report">
          <Download size={14} className="mr-1.5" /> My Report Card
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {summary.map((s) => (
          <div key={s.subject_id} className="card-flat p-5" data-testid={`att-summary-${s.subject_id}`}>
            <div className="overline">{s.subject_name}</div>
            <div className="font-display text-3xl font-bold mt-2">{s.percentage}%</div>
            <div className="mt-3 h-1.5 bg-slate-100 overflow-hidden">
              <div
                className="h-full"
                style={{ width: `${s.percentage}%`, background: s.percentage >= 75 ? "#10B981" : s.percentage >= 50 ? "#F59E0B" : "#EF4444" }}
              />
            </div>
            <div className="overline mt-3">
              Present {s.present}/{s.total}
            </div>
          </div>
        ))}
        {summary.length === 0 && (
          <div className="col-span-full border border-dashed border-slate-300 p-8 text-center text-slate-500">No attendance recorded yet.</div>
        )}
      </div>

      <div>
        <h2 className="font-display text-xl font-semibold mb-3">Recent records</h2>
        <div className="border border-slate-200">
          {records.slice(0, 30).map((r) => (
            <div key={`${r.subject_id}-${r.date}`} className="flex items-center justify-between px-4 py-2 border-b border-slate-200 last:border-0 text-sm">
              <div className="font-mono text-xs">{r.date}</div>
              <span className={`text-xs px-2 py-0.5 ${r.status === "present" ? "bg-green-50 text-green-700 border border-green-200" : r.status === "late" ? "bg-amber-50 text-amber-700 border border-amber-200" : "bg-red-50 text-red-700 border border-red-200"}`}>
                {r.status}
              </span>
            </div>
          ))}
          {records.length === 0 && <div className="px-4 py-6 text-center text-sm text-slate-500">No records.</div>}
        </div>
      </div>
    </div>
  );
}
