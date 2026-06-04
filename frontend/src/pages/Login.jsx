import { useState } from "react";
import { useNavigate, Navigate, Link } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { GraduationCap, Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState("");

  if (user) return <Navigate to="/" replace />;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    const res = await login(email, password);
    setSubmitting(false);
    if (res.ok) {
      toast.success(`Welcome back, ${res.user.name}`);
      navigate("/");
    } else {
      setError(res.error);
      toast.error(res.error);
    }
  };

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
            <div className="overline text-white/70">v1.0 · Learning Platform</div>
            <h1 className="font-display mt-4 text-4xl xl:text-5xl font-bold leading-[1.05] tracking-tight">
              Train. Track.<br />Place.
            </h1>
            <p className="mt-6 text-white/80 leading-relaxed">
              One platform for your training institute — manage subjects, attendance, assignments,
              live classes, and your placement cell in a single high-signal workspace.
            </p>
          </div>
        </div>
        <div className="relative z-10 grid grid-cols-3 gap-6 text-white/80">
          <div>
            <div className="font-display text-3xl font-bold text-white">5+</div>
            <div className="overline mt-1 text-white/60">Courses</div>
          </div>
          <div>
            <div className="font-display text-3xl font-bold text-white">3</div>
            <div className="overline mt-1 text-white/60">Roles</div>
          </div>
          <div>
            <div className="font-display text-3xl font-bold text-white">∞</div>
            <div className="overline mt-1 text-white/60">Students</div>
          </div>
        </div>
      </div>

      {/* Form side */}
      <div className="flex items-center justify-center p-6 md:p-12">
        <form
          data-testid="login-form"
          onSubmit={handleSubmit}
          className="w-full max-w-md space-y-6"
        >
          <div className="lg:hidden flex items-center gap-3 mb-2">
            <div className="w-10 h-10 grid place-items-center bg-[#002FA7] text-white">
              <GraduationCap size={22} />
            </div>
            <span className="font-display text-xl font-bold">NexLearn</span>
          </div>

          <div>
            <div className="overline">Sign in</div>
            <h2 className="font-display mt-2 text-3xl font-bold tracking-tight">Welcome back.</h2>
            <p className="text-sm text-slate-500 mt-2">Use the credentials provided by your administrator.</p>
          </div>

          <div className="space-y-4">
            <div>
              <Label htmlFor="email" className="overline">Email</Label>
              <Input
                id="email"
                data-testid="login-email-input"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@nexlearn.com"
                required
                className="mt-2 rounded-md"
              />
            </div>
            <div>
              <Label htmlFor="password" className="overline">Password</Label>
              <div className="relative mt-2">
                <Input
                  id="password"
                  data-testid="login-password-input"
                  type={showPwd ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="pr-10 rounded-md"
                />
                <button
                  type="button"
                  data-testid="toggle-password-visibility"
                  onClick={() => setShowPwd((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
          </div>

          {error && (
            <div data-testid="login-error" className="text-sm text-red-600 border border-red-200 bg-red-50 px-3 py-2">
              {error}
            </div>
          )}

          <Button
            data-testid="login-submit-btn"
            type="submit"
            disabled={submitting}
            className="w-full h-11 bg-[#002FA7] hover:bg-[#002480] text-white rounded-md font-medium"
          >
            {submitting ? "Signing in…" : "Sign in to NexLearn"}
          </Button>

          <div className="text-sm text-slate-500 text-center border-t border-slate-200 pt-4">
            New to NexLearn?{" "}
            <Link to="/signup" className="text-[#002FA7] hover:underline font-medium" data-testid="goto-signup-link">
              Create an account
            </Link>
          </div>
          <div className="text-xs text-slate-400 leading-relaxed">
            Trainer or admin? Ask your training coordinator for credentials — they create those accounts.
          </div>
        </form>
      </div>
    </div>
  );
}
