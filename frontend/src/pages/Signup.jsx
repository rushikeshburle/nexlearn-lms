import { useState } from "react";
import { useNavigate, Link, Navigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { api, formatApiError } from "@/lib/apiClient";
import { GraduationCap, Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export default function Signup() {
  const { user, refreshMe } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [showPwd, setShowPwd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (user) return <Navigate to="/" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (form.password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await api.post("/auth/signup", form);
      if (data.token) localStorage.setItem("nl_token", data.token);
      toast.success(`Welcome to NexLearn, ${data.user.name.split(" ")[0]}!`);
      await refreshMe();
      navigate("/");
    } catch (e) {
      const msg = formatApiError(e.response?.data?.detail) || e.message;
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const onChange = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-white">
      {/* Visual side */}
      <div className="hidden lg:flex flex-col justify-between p-12 bg-[#0F172A] text-white relative overflow-hidden">
        <div className="absolute inset-0 opacity-20" style={{ backgroundImage: "radial-gradient(circle at 20% 20%, #002FA7 0%, transparent 40%), radial-gradient(circle at 80% 70%, #FF2400 0%, transparent 30%)" }} />
        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 grid place-items-center bg-white text-[#002FA7]">
              <GraduationCap size={22} />
            </div>
            <span className="font-display text-xl font-bold tracking-tight">NexLearn</span>
          </div>
          <div className="mt-16 max-w-md">
            <div className="overline text-white/70">Create your account</div>
            <h1 className="font-display mt-4 text-4xl xl:text-5xl font-bold leading-[1.05] tracking-tight">
              Start learning<br />in 60 seconds.
            </h1>
            <p className="mt-6 text-white/80 leading-relaxed">
              Join NexLearn — get instant access to course material, live classes,
              assignments, and your placement cell. One account. Every device.
            </p>
          </div>
        </div>
        <div className="relative z-10 grid grid-cols-3 gap-6 text-white/80">
          <div>
            <div className="font-display text-3xl font-bold text-white">5+</div>
            <div className="overline mt-1 text-white/60">Courses</div>
          </div>
          <div>
            <div className="font-display text-3xl font-bold text-white">24×7</div>
            <div className="overline mt-1 text-white/60">Access</div>
          </div>
          <div>
            <div className="font-display text-3xl font-bold text-white">∞</div>
            <div className="overline mt-1 text-white/60">Replay</div>
          </div>
        </div>
      </div>

      {/* Form side */}
      <div className="flex items-center justify-center p-6 md:p-12">
        <form data-testid="signup-form" onSubmit={submit} className="w-full max-w-md space-y-6">
          <div className="lg:hidden flex items-center gap-3 mb-2">
            <div className="w-10 h-10 grid place-items-center bg-[#002FA7] text-white">
              <GraduationCap size={22} />
            </div>
            <span className="font-display text-xl font-bold">NexLearn</span>
          </div>

          <div>
            <div className="overline">Sign up</div>
            <h2 className="font-display mt-2 text-3xl font-bold tracking-tight">Create your account.</h2>
            <p className="text-sm text-slate-500 mt-2">A student profile will be created. Need a trainer/admin account? Ask your administrator.</p>
          </div>

          <div className="space-y-4">
            <div>
              <Label htmlFor="name" className="overline">Full name</Label>
              <Input id="name" data-testid="signup-name-input" value={form.name} onChange={onChange("name")} placeholder="Jane Doe" required className="mt-2 rounded-md" />
            </div>
            <div>
              <Label htmlFor="email" className="overline">Email</Label>
              <Input id="email" type="email" data-testid="signup-email-input" value={form.email} onChange={onChange("email")} placeholder="you@example.com" required className="mt-2 rounded-md" />
            </div>
            <div>
              <Label htmlFor="phone" className="overline">Phone (optional)</Label>
              <Input id="phone" data-testid="signup-phone-input" value={form.phone} onChange={onChange("phone")} placeholder="+91 …" className="mt-2 rounded-md" />
            </div>
            <div>
              <Label htmlFor="password" className="overline">Password</Label>
              <div className="relative mt-2">
                <Input
                  id="password"
                  data-testid="signup-password-input"
                  type={showPwd ? "text" : "password"}
                  value={form.password}
                  onChange={onChange("password")}
                  placeholder="At least 6 characters"
                  required
                  className="pr-10 rounded-md"
                />
                <button
                  type="button"
                  data-testid="signup-toggle-password"
                  onClick={() => setShowPwd((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
          </div>

          {error && (
            <div data-testid="signup-error" className="text-sm text-red-600 border border-red-200 bg-red-50 px-3 py-2">
              {error}
            </div>
          )}

          <Button
            data-testid="signup-submit-btn"
            type="submit"
            disabled={submitting}
            className="w-full h-11 bg-[#002FA7] hover:bg-[#002480] text-white rounded-md font-medium"
          >
            {submitting ? "Creating account…" : "Create account"}
          </Button>

          <div className="text-sm text-slate-500 text-center border-t border-slate-200 pt-4">
            Already have an account?{" "}
            <Link to="/login" className="text-[#002FA7] hover:underline font-medium" data-testid="goto-login-link">
              Sign in
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
