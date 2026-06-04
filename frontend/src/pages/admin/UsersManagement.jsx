import { useEffect, useState } from "react";
import { api } from "@/lib/apiClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Trash2, KeyRound, UserPlus } from "lucide-react";
import { toast } from "sonner";

export default function UsersManagement() {
  const [users, setUsers] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [form, setForm] = useState({ name: "", email: "", phone: "", role: "student", subject_ids: [] });
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  const load = async () => {
    const [u, s] = await Promise.all([api.get("/users"), api.get("/subjects")]);
    setUsers(u.data);
    setSubjects(s.data);
  };
  useEffect(() => { load().catch(() => {}); }, []);

  const create = async () => {
    if (!form.name || !form.email) return toast.error("Name and email are required");
    setCreating(true);
    try {
      const { data } = await api.post("/users", form);
      toast.success(`Created. Temp password: ${data.temp_password}`, { duration: 10000 });
      setForm({ name: "", email: "", phone: "", role: "student", subject_ids: [] });
      setOpen(false);
      load();
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Failed");
    } finally {
      setCreating(false);
    }
  };

  const reset = async (id) => {
    const { data } = await api.post(`/users/${id}/reset-password`);
    toast.success(`New temp password: ${data.temp_password}`, { duration: 10000 });
  };
  const remove = async (id) => {
    if (!confirm("Delete this user?")) return;
    await api.delete(`/users/${id}`);
    load();
  };
  const toggleSubject = async (u, sid) => {
    const set = new Set(u.subject_ids || []);
    if (set.has(sid)) set.delete(sid); else set.add(sid);
    await api.patch(`/users/${u.id}`, { subject_ids: Array.from(set) });
    load();
  };

  return (
    <div data-testid="users-management">
      <div className="flex items-end justify-between mb-6">
        <div>
          <div className="overline">Admin</div>
          <h1 className="font-display text-3xl font-bold tracking-tight mt-2">Users</h1>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-[#002FA7] hover:bg-[#002480] text-white" data-testid="add-user-btn">
              <UserPlus size={16} className="mr-2" /> Add user
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader><DialogTitle>Create user</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div>
                <Label className="overline">Name</Label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} data-testid="user-name" />
              </div>
              <div>
                <Label className="overline">Email</Label>
                <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} data-testid="user-email" />
              </div>
              <div>
                <Label className="overline">Phone</Label>
                <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} data-testid="user-phone" />
              </div>
              <div>
                <Label className="overline">Role</Label>
                <Select value={form.role} onValueChange={(v) => setForm({ ...form, role: v })}>
                  <SelectTrigger data-testid="user-role"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="student">Student</SelectItem>
                    <SelectItem value="trainer">Trainer</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="overline">Assign subjects</Label>
                <div className="flex flex-wrap gap-2 mt-1">
                  {subjects.map((s) => {
                    const active = form.subject_ids.includes(s.id);
                    return (
                      <button
                        key={s.id}
                        data-testid={`subj-toggle-${s.code}`}
                        type="button"
                        onClick={() => {
                          const next = new Set(form.subject_ids);
                          active ? next.delete(s.id) : next.add(s.id);
                          setForm({ ...form, subject_ids: Array.from(next) });
                        }}
                        className={`text-xs px-2 py-1 border ${active ? "bg-[#002FA7] text-white border-[#002FA7]" : "bg-white border-slate-200 text-slate-600"}`}
                      >
                        {s.code}
                      </button>
                    );
                  })}
                </div>
              </div>
              <Button onClick={create} disabled={creating} className="w-full bg-[#002FA7] hover:bg-[#002480] text-white" data-testid="create-user-btn">
                {creating ? "Creating…" : "Create user"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="border border-slate-200">
        <div className="grid grid-cols-12 px-4 py-2 bg-slate-50 border-b border-slate-200 overline">
          <div className="col-span-3">Name</div>
          <div className="col-span-3">Email / Phone</div>
          <div className="col-span-2">Role</div>
          <div className="col-span-3">Subjects</div>
          <div className="col-span-1 text-right">Actions</div>
        </div>
        {users.map((u) => (
          <div key={u.id} className="grid grid-cols-12 px-4 py-3 border-b last:border-0 border-slate-200 items-start text-sm" data-testid={`user-row-${u.id}`}>
            <div className="col-span-3">
              <div className="font-medium">{u.name}</div>
              {u.student_id && <div className="overline mt-0.5 font-mono">{u.student_id}</div>}
            </div>
            <div className="col-span-3">
              <div>{u.email}</div>
              <div className="text-xs text-slate-500">{u.phone || "—"}</div>
            </div>
            <div className="col-span-2">
              <span className={`text-xs px-2 py-0.5 border ${u.role === "admin" ? "bg-red-50 border-red-200 text-red-700" : u.role === "trainer" ? "bg-blue-50 border-blue-200 text-blue-700" : "bg-slate-50 border-slate-200 text-slate-700"}`}>
                {u.role}
              </span>
            </div>
            <div className="col-span-3 flex flex-wrap gap-1">
              {subjects.map((s) => {
                const active = u.subject_ids?.includes(s.id);
                return (
                  <button key={s.id} onClick={() => toggleSubject(u, s.id)} className={`text-[10px] px-1.5 py-0.5 border ${active ? "bg-[#002FA7] text-white border-[#002FA7]" : "bg-white border-slate-200 text-slate-500"}`}>
                    {s.code}
                  </button>
                );
              })}
            </div>
            <div className="col-span-1 flex items-center justify-end gap-2">
              <button onClick={() => reset(u.id)} className="text-slate-400 hover:text-[#002FA7]" title="Reset password" data-testid={`reset-${u.id}`}><KeyRound size={14} /></button>
              <button onClick={() => remove(u.id)} className="text-slate-400 hover:text-red-600" title="Delete" data-testid={`del-${u.id}`}><Trash2 size={14} /></button>
            </div>
          </div>
        ))}
        {users.length === 0 && <div className="px-4 py-6 text-center text-sm text-slate-500">No users yet.</div>}
      </div>
    </div>
  );
}
