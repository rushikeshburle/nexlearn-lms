import { useEffect, useState } from "react";
import { api } from "@/lib/apiClient";
import { Megaphone, X } from "lucide-react";

export default function NotificationsBanner() {
  const [items, setItems] = useState([]);
  const [dismissed, setDismissed] = useState(() => new Set(JSON.parse(localStorage.getItem("nl_dismissed_notifs") || "[]")));

  useEffect(() => {
    api.get("/notifications").then(({ data }) => setItems(data)).catch(() => {});
  }, []);

  const dismiss = (id) => {
    const next = new Set(dismissed);
    next.add(id);
    setDismissed(next);
    localStorage.setItem("nl_dismissed_notifs", JSON.stringify(Array.from(next)));
  };

  const visible = items.filter((n) => !dismissed.has(n.id)).slice(0, 3);
  if (visible.length === 0) return null;

  return (
    <div className="space-y-2" data-testid="notifications-banner">
      {visible.map((n) => (
        <div key={n.id} className="border border-amber-200 bg-amber-50 px-4 py-3 flex items-start gap-3" data-testid={`banner-${n.id}`}>
          <Megaphone size={16} className="text-[#FF2400] mt-0.5 shrink-0" />
          <div className="flex-1">
            <div className="font-medium text-sm text-amber-900">{n.title}</div>
            <div className="text-sm text-amber-900/80 mt-0.5 whitespace-pre-wrap">{n.message}</div>
            <div className="overline mt-1 text-amber-800/70">{new Date(n.created_at).toLocaleString()}</div>
          </div>
          <button onClick={() => dismiss(n.id)} className="text-amber-900/60 hover:text-amber-900" data-testid={`dismiss-${n.id}`}><X size={14} /></button>
        </div>
      ))}
    </div>
  );
}
