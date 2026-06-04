import { useEffect, useState } from "react";
import { api } from "@/lib/apiClient";
import { Button } from "@/components/ui/button";
import { Shield, ShieldCheck, ShieldX, Smartphone } from "lucide-react";
import { toast } from "sonner";

export default function DevicesAdmin() {
  const [pending, setPending] = useState([]);
  const [users, setUsers] = useState([]);

  const load = async () => {
    const [p, u] = await Promise.all([
      api.get("/pending-devices"),
      api.get("/users"),
    ]);
    setPending(p.data);
    setUsers(u.data);
  };
  useEffect(() => { load().catch(() => {}); }, []);

  const approve = async (uid, did) => {
    await api.post(`/users/${uid}/devices/${did}/approve`);
    toast.success("Device approved");
    load();
  };
  const revoke = async (uid, did) => {
    if (!confirm("Revoke this device?")) return;
    await api.delete(`/users/${uid}/devices/${did}`);
    toast.success("Device revoked");
    load();
  };

  return (
    <div data-testid="devices-admin" className="space-y-8">
      <div>
        <div className="overline">Security</div>
        <h1 className="font-display text-3xl font-bold tracking-tight mt-2">Device Approvals</h1>
        <p className="text-sm text-slate-500 mt-1">One account = one device. Approve new devices before students can log in elsewhere.</p>
      </div>

      <div>
        <h2 className="font-display text-lg font-semibold mb-3 flex items-center gap-2"><Shield size={16} className="text-[#FF2400]" /> Pending approvals</h2>
        <div className="border border-slate-200">
          {pending.map((p) => (
            p.pending_devices.map((d) => (
              <div key={`${p.user_id}-${d.device_id}`} className="flex items-center justify-between px-4 py-3 border-b last:border-0 border-slate-200" data-testid={`pending-${d.device_id}`}>
                <div className="flex items-center gap-3">
                  <Smartphone size={16} className="text-slate-400" />
                  <div>
                    <div className="font-medium text-sm">{p.name} <span className="text-slate-400 text-xs">· {p.email}</span></div>
                    <div className="overline mt-0.5">{d.name} · added {new Date(d.added_at).toLocaleString()}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button size="sm" onClick={() => approve(p.user_id, d.device_id)} className="bg-[#002FA7] hover:bg-[#002480] text-white" data-testid={`approve-${d.device_id}`}>
                    <ShieldCheck size={14} className="mr-1.5" /> Approve
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => revoke(p.user_id, d.device_id)} data-testid={`revoke-${d.device_id}`}>
                    <ShieldX size={14} className="mr-1.5" /> Reject
                  </Button>
                </div>
              </div>
            ))
          ))}
          {pending.length === 0 && (
            <div className="px-4 py-6 text-center text-sm text-slate-500">No pending devices.</div>
          )}
        </div>
      </div>

      <div>
        <h2 className="font-display text-lg font-semibold mb-3">All registered devices</h2>
        <div className="border border-slate-200">
          {users.filter((u) => (u.devices || []).length > 0).map((u) => (
            <div key={u.id} className="border-b last:border-0 border-slate-200">
              <div className="px-4 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <div className="font-medium text-sm">{u.name}</div>
                <div className="overline">{u.email} · {u.role}</div>
              </div>
              {(u.devices || []).map((d) => (
                <div key={d.device_id} className="flex items-center justify-between px-6 py-2 text-sm">
                  <div>
                    <div className="font-mono text-xs text-slate-500 truncate max-w-xs">{d.device_id.slice(0, 24)}…</div>
                    <div className="overline">{d.name}</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`text-xs px-2 py-0.5 border ${d.approved ? "bg-green-50 border-green-200 text-green-700" : "bg-amber-50 border-amber-200 text-amber-700"}`}>
                      {d.approved ? "Approved" : "Pending"}
                    </span>
                    <button onClick={() => revoke(u.id, d.device_id)} className="text-slate-400 hover:text-red-600 text-xs">Remove</button>
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
