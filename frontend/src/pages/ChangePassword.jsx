import { useState } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { api, formatApiError } from "@/lib/apiClient";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { ShieldCheck } from "lucide-react";
import { toast } from "sonner";

export default function ChangePassword() {
  const { user, refreshMe } = useAuth();
  const navigate = useNavigate();
  const [current, setCurrent] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (!user) return <Navigate to="/login" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (newPwd.length < 6) return setError("New password must be at least 6 characters");
    if (newPwd !== confirm) return setError("Passwords do not match");
    setSubmitting(true);
    try {
      await api.post("/auth/change-password", { current_password: current, new_password: newPwd });
      await refreshMe();
      toast.success("Password updated");
      navigate("/");
    } catch (e) {
      setError(formatApiError(e.response?.data?.detail) || e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const forced = user.must_change_password;

  return (
    <div className="min-h-screen bg-white grid place-items-center p-6">
      <form onSubmit={submit} className="w-full max-w-md space-y-6" data-testid="change-password-form">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 grid place-items-center bg-[#002FA7] text-white">
            <ShieldCheck size={20} />
          </div>
          <div>
            <div className="overline">{forced ? "Action required" : "Security"}</div>
            <h1 className="font-display text-2xl font-bold tracking-tight">Change your password</h1>
          </div>
        </div>
        {forced && (
          <div className="text-sm bg-amber-50 border border-amber-200 text-amber-900 px-3 py-2" data-testid="must-change-banner">
            Your administrator set a temporary password. Please choose a new one to continue.
          </div>
        )}
        <div>
          <Label className="overline">Current password</Label>
          <Input type="password" value={current} onChange={(e) => setCurrent(e.target.value)} required data-testid="cp-current" className="mt-2" />
        </div>
        <div>
          <Label className="overline">New password</Label>
          <Input type="password" value={newPwd} onChange={(e) => setNewPwd(e.target.value)} required data-testid="cp-new" className="mt-2" />
        </div>
        <div>
          <Label className="overline">Confirm new password</Label>
          <Input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required data-testid="cp-confirm" className="mt-2" />
        </div>
        {error && <div className="text-sm text-red-600 border border-red-200 bg-red-50 px-3 py-2" data-testid="cp-error">{error}</div>}
        <Button type="submit" disabled={submitting} className="w-full h-11 bg-[#002FA7] hover:bg-[#002480] text-white" data-testid="cp-submit">
          {submitting ? "Updating…" : "Update password"}
        </Button>
      </form>
    </div>
  );
}
