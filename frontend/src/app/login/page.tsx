"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { authApi } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";

const ROLE_DESTINATIONS: Record<string, string> = {
  Receptionist: "/reception",
  Manager: "/manager",
  CleaningStaff: "/housekeeping",
  MaintenanceStaff: "/maintenance",
  KitchenStaff: "/kitchen",
  Server: "/kitchen",
};

const ROLES = [
  { label: "Reception", icon: "🛎" },
  { label: "Housekeeping", icon: "🧹" },
  { label: "Maintenance", icon: "🔧" },
  { label: "Kitchen", icon: "🍽" },
  { label: "Manager", icon: "📊" },
];

export default function LoginPage() {
  const router = useRouter();
  const setUser = useAuthStore((s) => s.setUser);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await authApi.login({ email, password });
      if (user.role === "Client") {
        toast.error("Guest accounts are not permitted here.");
        return;
      }
      setUser(user);
      toast.success(`Welcome, ${user.role}`);
      router.push(ROLE_DESTINATIONS[user.role] ?? "/manager");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Invalid credentials");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-navy-900 flex">

      {/* ── Left panel ── */}
      <div className="hidden lg:flex lg:w-[52%] relative flex-col justify-between p-14 overflow-hidden">
        {/* Grid texture */}
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              "linear-gradient(rgba(200,240,122,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(200,240,122,0.04) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
        />
        {/* Glow orbs */}
        <div className="absolute -right-32 top-20 w-96 h-96 rounded-full bg-gold-500/5 blur-3xl pointer-events-none" />
        <div className="absolute left-0 bottom-0 w-64 h-64 rounded-full bg-gold-500/5 blur-3xl pointer-events-none" />

        {/* Logo */}
        <div className="relative flex items-center gap-3">
          <div className="w-9 h-9 rounded-sm bg-gold-500 flex items-center justify-center shrink-0">
            <span className="text-navy-900 font-bold text-base">H</span>
          </div>
          <span className="font-serif text-xl tracking-widest text-white">
            Hotel<span className="text-gold-500 italic">OS</span>
          </span>
        </div>

        {/* Headline */}
        <div className="relative">
          <div className="flex items-center gap-3 mb-6">
            <span className="h-px w-8 bg-gold-500/40" />
            <span className="text-gold-500/70 text-xs tracking-[0.3em] uppercase font-medium">Staff Portal</span>
          </div>
          <h1 className="font-serif text-5xl font-light text-white leading-tight mb-5">
            Operations,<br />
            <span className="text-gold-500 italic">managed.</span>
          </h1>
          <p className="text-slate-500 text-sm leading-relaxed max-w-xs font-light">
            The central hub for every team — from reception to kitchen — all in one place.
          </p>

          {/* Role pills */}
          <div className="flex flex-wrap gap-2 mt-10">
            {ROLES.map((r) => (
              <span
                key={r.label}
                className="text-xs text-slate-500 border border-navy-600 rounded-sm px-3 py-1.5 flex items-center gap-1.5"
              >
                <span className="text-base leading-none">{r.icon}</span>
                {r.label}
              </span>
            ))}
          </div>
        </div>

        {/* Bottom note */}
        <p className="relative text-xs text-slate-700 font-light">
          © {new Date().getFullYear()} GrandStay Hotels
        </p>
      </div>

      {/* ── Right panel — form ── */}
      <div className="flex-1 flex items-center justify-center p-8 bg-navy-800 border-l border-navy-700">
        <div className="w-full max-w-sm">

          {/* Mobile logo */}
          <div className="flex items-center gap-3 mb-12 lg:hidden">
            <div className="w-8 h-8 rounded-sm bg-gold-500 flex items-center justify-center">
              <span className="text-navy-900 font-bold text-sm">H</span>
            </div>
            <span className="font-serif text-lg text-white">
              Hotel<span className="text-gold-500 italic">OS</span>
            </span>
          </div>

          <div className="mb-10">
            <h2 className="font-serif text-3xl font-light text-white mb-2">Staff sign in</h2>
            <p className="text-slate-500 text-sm font-light">Enter your credentials to access the dashboard.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label>Email address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="staff@grandstay.com"
                autoComplete="email"
                required
              />
            </div>

            <div>
              <label>Password</label>
              <div className="relative">
                <input
                  type={showPw ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  required
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 text-xs"
                >
                  {showPw ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gold-500 hover:bg-gold-400 disabled:opacity-50 disabled:cursor-not-allowed text-navy-900 font-semibold text-xs tracking-widest uppercase py-3.5 rounded-sm transition-colors flex items-center justify-center gap-2 mt-3"
            >
              {loading ? (
                <>
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                  </svg>
                  Signing in…
                </>
              ) : (
                "Sign in →"
              )}
            </button>
          </form>

          <p className="text-slate-700 text-xs text-center mt-10 font-light">
            Staff accounts are managed by the hotel manager.
          </p>
        </div>
      </div>

    </div>
  );
}
