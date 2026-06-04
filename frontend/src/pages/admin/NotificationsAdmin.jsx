import { useEffect, useState } from "react";
import { api } from "@/lib/apiClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Megaphone, Trash2, Send } from "lucide-react";
import { toast } from "sonner";

export default function NotificationsAdmin() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ title: "", message: "", target_role: "all" });
  const [submitting, setSubmitting] = useState(false);

  const load = () => api.get("/notifications").then(({ data }) => setItems(data));
  useEffect(() => { load().catch(() => {}); }, []);

  const send = async () => {
    if (!form.title || !form.message) return toast.error("Title and message required");
    setSubmitting(true);
    try {
      await api.post("/notifications", form);
      toast.success("Notification sent");
      setForm({ title: "", message: "", target_role: "all" });
      load();
    } finally { setSubmitting(false); }
  };
  const remove = async (id) => { if (confirm("Delete?")) { await api.delete(`/notifications/${id}`); load(); } };

  return (
    <div data-testid="notifications-admin" className="space-y-6">
      <div>
        <div className="overline">Admin</div>
        <h1 className="font-display text-3xl font-bold tracking-tight mt-2">Notifications</h1>
        <p className="text-sm text-slate-500 mt-1">Broadcast announcements to students, trainers, or everyone.</p>
      </div>

      <div className="card-flat p-5 space-y-3">
        <div className="overline">Compose</div>
        <Input placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} data-testid="notif-title" />
        <Textarea placeholder="Message" rows={4} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} data-testid="notif-message" />
        <div className="flex items-center gap-3">
          <Label className="overline">Audience</Label>
          <Select value={form.target_role} onValueChange={(v) => setForm({ ...form, target_role: v })}>
            <SelectTrigger className="w-48" data-testid="notif-audience"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Everyone</SelectItem>
              <SelectItem value="student">Students only</SelectItem>
              <SelectItem value="trainer">Trainers only</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={send} disabled={submitting} className="bg-[#002FA7] hover:bg-[#002480] text-white ml-auto" data-testid="notif-send">
            <Send size={14} className="mr-1.5" /> Send
          </Button>
        </div>
      </div>

      <div className="border border-slate-200">
        {items.map((n) => (
          <div key={n.id} className="px-4 py-3 border-b last:border-0 border-slate-200" data-testid={`notif-${n.id}`}>
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1">
                <div className="overline flex items-center gap-1.5">
                  <Megaphone size={12} className="text-[#FF2400]" />
                  {n.target_role} · {new Date(n.created_at).toLocaleString()}
                </div>
                <div className="font-medium mt-1">{n.title}</div>
                <div className="text-sm text-slate-600 mt-1 whitespace-pre-wrap">{n.message}</div>
              </div>
              <button onClick={() => remove(n.id)} className="text-slate-400 hover:text-red-600"><Trash2 size={14} /></button>
            </div>
          </div>
        ))}
        {items.length === 0 && <div className="px-4 py-6 text-center text-sm text-slate-500">No notifications sent.</div>}
      </div>
    </div>
  );
}
