import { useEffect, useState } from "react";
import { api } from "@/lib/apiClient";
import { Radio, ExternalLink } from "lucide-react";

export default function LiveClasses() {
  const [classes, setClasses] = useState([]);
  useEffect(() => { api.get("/live-classes").then(({ data }) => setClasses(data)); }, []);

  return (
    <div data-testid="live-classes-page">
      <div className="overline">Live</div>
      <h1 className="font-display text-3xl font-bold tracking-tight mt-2 mb-6">Live Classes</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {classes.map((c) => (
          <div key={c.id} className="card-flat p-5" data-testid={`live-card-${c.id}`}>
            <div className="flex items-center justify-between">
              <div className="overline flex items-center gap-1.5">
                <Radio size={12} className="text-[#FF2400] animate-pulse" /> Scheduled
              </div>
              <div className="text-xs text-slate-500 font-mono">{c.duration_min}m</div>
            </div>
            <div className="font-display font-semibold text-lg mt-2">{c.title}</div>
            <div className="overline mt-1">{new Date(c.scheduled_at).toLocaleString()}</div>
            <a
              href={c.link}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 mt-4 px-3 py-1.5 bg-[#002FA7] text-white text-sm hover:bg-[#002480]"
            >
              Join class <ExternalLink size={14} />
            </a>
          </div>
        ))}
        {classes.length === 0 && (
          <div className="col-span-full border border-dashed border-slate-300 p-8 text-center text-slate-500">No live classes scheduled.</div>
        )}
      </div>
    </div>
  );
}
