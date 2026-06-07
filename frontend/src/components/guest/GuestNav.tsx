"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useAuthStore } from "@/store/authStore";

const LINKS = [
  { href: "/guest", label: "Home" },
  { href: "/guest/rooms", label: "Rooms" },
  { href: "/guest/dining", label: "Dining" },
];

export default function GuestNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, clearUser } = useAuthStore();
  const isGuest = !!user && user.role === "Client";
  const [menuOpen, setMenuOpen] = useState(false);

  const logout = () => {
    clearUser();
    setMenuOpen(false);
    router.push("/guest");
  };

  const isActive = (href: string) =>
    href === "/guest" ? pathname === "/guest" : pathname.startsWith(href);

  return (
    <header className="sticky top-0 z-40 border-b border-navy-700/60 bg-navy-900/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
        <Link href="/guest" className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-sm bg-gold-500 font-bold text-navy-900">
            G
          </span>
          <span className="font-serif text-lg tracking-wide text-white">
            Grand<span className="text-gold-500">Stay</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`rounded-md px-3 py-2 text-sm transition-colors ${
                isActive(l.href)
                  ? "text-gold-400"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              {l.label}
            </Link>
          ))}
          {isGuest && (
            <Link
              href="/guest/bookings"
              className={`rounded-md px-3 py-2 text-sm transition-colors ${
                isActive("/guest/bookings")
                  ? "text-gold-400"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              My Trips
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-2">
          {isGuest ? (
            <div className="relative">
              <button
                onClick={() => setMenuOpen((o) => !o)}
                className="flex items-center gap-2 rounded-full border border-navy-600 py-1.5 pl-1.5 pr-3 text-sm text-slate-200 transition-colors hover:border-navy-500"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-navy-700 text-xs font-semibold uppercase text-gold-400">
                  {user.email.charAt(0)}
                </span>
                <span className="hidden max-w-[140px] truncate sm:inline">
                  {user.email}
                </span>
              </button>
              {menuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setMenuOpen(false)}
                  />
                  <div className="absolute right-0 z-20 mt-2 w-44 overflow-hidden rounded-lg border border-navy-700 bg-navy-800 py-1 shadow-2xl">
                    <Link
                      href="/guest/bookings"
                      onClick={() => setMenuOpen(false)}
                      className="block px-4 py-2 text-sm text-slate-300 hover:bg-navy-700 hover:text-white md:hidden"
                    >
                      My Trips
                    </Link>
                    <Link
                      href="/guest/profile"
                      onClick={() => setMenuOpen(false)}
                      className="block px-4 py-2 text-sm text-slate-300 hover:bg-navy-700 hover:text-white"
                    >
                      Profile
                    </Link>
                    <button
                      onClick={logout}
                      className="block w-full px-4 py-2 text-left text-sm text-slate-400 hover:bg-navy-700 hover:text-red-400"
                    >
                      Sign out
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <>
              <Link
                href="/guest/login"
                className="rounded-md px-3 py-2 text-sm text-slate-300 transition-colors hover:text-white"
              >
                Sign in
              </Link>
              <Link href="/guest/register"
                className="rounded-sm bg-gold-500 px-4 py-2 text-xs font-medium tracking-widest uppercase text-[#0a1a0a] hover:bg-gold-400">
                   Join
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
