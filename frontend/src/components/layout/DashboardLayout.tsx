"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { useEffect, useState } from "react";
import type { Role } from "@/types";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import { authApi } from "@/lib/api";
import toast from "react-hot-toast";

interface NavItem {
  href: string;
  label: string;
  icon?: string;
}

interface Props {
  title: string;
  navItems: NavItem[];
  allowedRoles: Role[];
  children: React.ReactNode;
}

const ROLE_COLOR: Record<string, string> = {
  Manager:        "text-gold-500",
  Receptionist:   "text-blue-400",
  CleaningStaff:  "text-emerald-400",
  MaintenanceStaff:"text-orange-400",
  KitchenStaff:   "text-pink-400",
  Server:         "text-purple-400",
};

export default function DashboardLayout({
  title,
  navItems,
  allowedRoles,
  children,
}: Props) {
  const { user, isLoading, clearUser } = useAuthStore();
  const pathname = usePathname();
  const router   = useRouter();

  const isAllowed = !isLoading && !!user && allowedRoles.includes(user.role as Role);
  const needsRedirect = !isLoading && !isAllowed;

  useEffect(() => {
    if (needsRedirect) router.push("/login");
  }, [needsRedirect, router]);

  const [showChangePw, setShowChangePw] = useState(false);
  const [changePwForm, setChangePwForm] = useState({
    currentPassword: "",
    newPassword:     "",
    confirmPassword: "",
  });
  const [changePwLoading, setChangePwLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  if (isLoading || !user) return null;

  const logout = () => {
    clearUser();
    router.push("/login");
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (changePwForm.newPassword !== changePwForm.confirmPassword) {
      toast.error("New passwords do not match");
      return;
    }
    if (changePwForm.newPassword.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }
    setChangePwLoading(true);
    try {
      await authApi.changePassword(
        user.id,
        changePwForm.currentPassword,
        changePwForm.newPassword
      );
      toast.success("Password changed successfully");
      setShowChangePw(false);
      setChangePwForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to change password");
    } finally {
      setChangePwLoading(false);
    }
  };

  const roleColor = ROLE_COLOR[user.role] ?? "text-gold-500";
  const initials  = user.email.slice(0, 2).toUpperCase();

  return (
    <div className="flex h-screen bg-navy-900 overflow-hidden">

      {/* ── Sidebar ── */}
      <aside className="w-60 shrink-0 bg-navy-800 border-r border-navy-700 flex flex-col">

        {/* Brand */}
        <div className="px-5 py-5 border-b border-navy-700 flex items-center justify-between">
          <div>
            <Link href="/" className="font-serif text-lg text-white">
              Grand<span className="text-gold-500 italic">Stay</span>
            </Link>
            <p className="text-[10px] text-slate-600 mt-0.5 tracking-widest uppercase font-medium">{title}</p>
          </div>
          <div className={`w-2 h-2 rounded-full bg-gold-500 opacity-60`} />
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-5 space-y-0.5 overflow-y-auto scrollbar-hide">
          {navItems.map((item) => {
            const active = pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-sm text-sm transition-all ${
                  active
                    ? "bg-navy-700 text-white"
                    : "text-slate-500 hover:text-slate-200 hover:bg-navy-700/40"
                }`}
              >
                <span
                  className={`w-1 h-4 rounded-full shrink-0 transition-all ${
                    active ? "bg-gold-500" : "bg-transparent"
                  }`}
                />
                <span className="font-light tracking-wide">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* User footer */}
        <div className="px-4 py-4 border-t border-navy-700">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded-sm bg-navy-700 flex items-center justify-center shrink-0">
              <span className={`text-xs font-semibold ${roleColor}`}>{initials}</span>
            </div>
            <div className="min-w-0">
              <p className="text-xs text-slate-300 truncate font-light">{user.email}</p>
              <p className={`text-[10px] mt-0.5 ${roleColor}`}>{user.role}</p>
            </div>
          </div>
          <div className="flex gap-3 pl-11">
            <button
              onClick={() => setShowChangePw(true)}
              className="text-[11px] text-slate-600 hover:text-slate-300 transition-colors"
            >
              Password
            </button>
            <span className="text-slate-700">·</span>
            <button
              onClick={logout}
              className="text-[11px] text-slate-600 hover:text-red-400 transition-colors"
            >
              Sign out
            </button>
          </div>
        </div>
      </aside>

      {/* ── Main content ── */}
      <main className="flex-1 overflow-y-auto scrollbar-hide">
        <div className="p-7 max-w-screen-xl">{children}</div>
      </main>

      <Modal open={showChangePw} onClose={() => setShowChangePw(false)} title="Change Password">
        <form onSubmit={handleChangePassword} className="space-y-4">
          <div>
            <label>Current Password</label>
            <input
              type="password"
              value={changePwForm.currentPassword}
              onChange={(e) => setChangePwForm((f) => ({ ...f, currentPassword: e.target.value }))}
              required
            />
          </div>
          <div>
            <label>New Password</label>
            <input
              type="password"
              value={changePwForm.newPassword}
              onChange={(e) => setChangePwForm((f) => ({ ...f, newPassword: e.target.value }))}
              minLength={8}
              required
            />
          </div>
          <div>
            <label>Confirm New Password</label>
            <input
              type="password"
              value={changePwForm.confirmPassword}
              onChange={(e) => setChangePwForm((f) => ({ ...f, confirmPassword: e.target.value }))}
              minLength={8}
              required
            />
          </div>
          <div className="flex gap-3 justify-end">
            <Button variant="ghost" type="button" onClick={() => setShowChangePw(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={changePwLoading}>
              Change Password
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
