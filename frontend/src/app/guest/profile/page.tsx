"use client";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { authApi } from "@/lib/api";
import { useGuestAuth } from "@/hooks/useGuestAuth";
import { useAuthStore } from "@/store/authStore";
import { PageLoader } from "@/components/ui/LoadingSkeleton";

interface Profile {
  accountId: string;
  email: string;
  role: string;
  firstName: string | null;
  lastName: string | null;
}

export default function GuestProfilePage() {
  const { user, isLoading, isGuest } = useGuestAuth();
  const clearUser = useAuthStore((s) => s.clearUser);

  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isGuest || !user) return;
    let active = true;
    (async () => {
      try {
        const data = await authApi.getUserById(user.id);
        if (active) setProfile(data as Profile);
      } catch {
        /* fall back to token info below */
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [isGuest, user]);

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (pw.next !== pw.confirm) {
      toast.error("New passwords do not match");
      return;
    }
    if (pw.next.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }
    setSaving(true);
    try {
      await authApi.changePassword(user.id, pw.current, pw.next);
      toast.success("Password updated");
      setPw({ current: "", next: "", confirm: "" });
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Could not update password");
    } finally {
      setSaving(false);
    }
  };

  if (isLoading || !isGuest || loading) return <PageLoader />;

  const name =
    profile?.firstName || profile?.lastName
      ? `${profile?.firstName ?? ""} ${profile?.lastName ?? ""}`.trim()
      : "Guest";

  return (
    <div className="mx-auto max-w-2xl px-5 py-8">
      <h1 className="mb-6 font-serif text-3xl text-white">Profile</h1>

      <div className="rounded-2xl border border-navy-700 bg-navy-800 p-6">
        <div className="flex items-center gap-4">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-navy-700 text-xl font-semibold uppercase text-gold-400">
            {(profile?.email ?? user?.email ?? "G").charAt(0)}
          </span>
          <div>
            <p className="font-serif text-xl text-white">{name}</p>
            <p className="text-sm text-slate-500">{profile?.email ?? user?.email}</p>
          </div>
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-navy-700 bg-navy-800 p-6">
        <h2 className="mb-4 font-serif text-lg text-white">Change password</h2>
        <form onSubmit={changePassword} className="space-y-4">
          <div>
            <label>Current password</label>
            <input
              type="password"
              value={pw.current}
              onChange={(e) => setPw((p) => ({ ...p, current: e.target.value }))}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label>New password</label>
              <input
                type="password"
                value={pw.next}
                onChange={(e) => setPw((p) => ({ ...p, next: e.target.value }))}
                minLength={8}
                required
              />
            </div>
            <div>
              <label>Confirm</label>
              <input
                type="password"
                value={pw.confirm}
                onChange={(e) => setPw((p) => ({ ...p, confirm: e.target.value }))}
                minLength={8}
                required
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-gold-500 px-5 py-2.5 text-sm font-semibold text-navy-900 hover:bg-gold-400 disabled:opacity-50"
          >
            {saving ? "Saving…" : "Update password"}
          </button>
        </form>
      </div>

      <button
        onClick={clearUser}
        className="mt-6 text-sm text-slate-500 hover:text-red-400"
      >
        Sign out
      </button>
    </div>
  );
}
