"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { menuApi } from "@/lib/api";
import type { MenuItemResponse } from "@/types";
import { useAuthStore } from "@/store/authStore";
import { PageLoader } from "@/components/ui/LoadingSkeleton";

const CATEGORY_ORDER = ["Breakfast", "Mains", "Desserts", "Drinks"];
const ACCENT: Record<string, string> = {
  Breakfast: "#fbbf24",
  Mains: "#34d399",
  Desserts: "#f472b6",
  Drinks: "#60a5fa",
};

export default function DiningPage() {
  const { user } = useAuthStore();
  const isGuest = !!user && user.role === "Client";
  const [menu, setMenu] = useState<MenuItemResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const m = await menuApi.getAll();
        if (active) setMenu(m.filter((i) => i.isAvailable));
      } catch (e: unknown) {
        if (active) setError(e instanceof Error ? e.message : "Could not load menu");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <PageLoader />;

  const grouped = menu.reduce<Record<string, MenuItemResponse[]>>((acc, item) => {
    (acc[item.category] ??= []).push(item);
    return acc;
  }, {});
  const categories = [
    ...CATEGORY_ORDER.filter((c) => grouped[c]),
    ...Object.keys(grouped).filter((c) => !CATEGORY_ORDER.includes(c)),
  ];

  return (
    <div className="mx-auto max-w-4xl px-5 py-10">
      <div className="mb-10 text-center">
        <span className="text-xs uppercase tracking-[0.3em] text-gold-500/80">
          In-room dining
        </span>
        <h1 className="mt-3 font-serif text-4xl text-white">The Menu</h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-slate-500">
          Available to guests throughout their stay. Order from your room and
          track it from kitchen to door.
        </p>
      </div>

      {error ? (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-6 text-center text-sm text-red-300">
          {error}
        </div>
      ) : (
        <div className="space-y-12">
          {categories.map((cat) => (
            <section key={cat}>
              <div className="mb-5 flex items-center gap-3">
                <span
                  className="h-px w-8"
                  style={{ background: ACCENT[cat] || "#94a3b8" }}
                />
                <h2 className="font-serif text-2xl text-white">{cat}</h2>
              </div>
              <div className="grid grid-cols-1 gap-x-10 gap-y-5 sm:grid-cols-2">
                {grouped[cat].map((item) => (
                  <div key={item.id} className="flex items-baseline gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-2">
                        <span className="font-medium text-white">{item.name}</span>
                        <span className="h-px flex-1 translate-y-[-2px] border-b border-dashed border-navy-600" />
                        <span className="font-semibold text-gold-400">
                          ${item.price}
                        </span>
                      </div>
                      <p className="mt-0.5 text-sm leading-relaxed text-slate-500">
                        {item.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      <div className="mt-12 rounded-2xl border border-navy-700 bg-navy-800 p-6 text-center">
        {isGuest ? (
          <>
            <p className="font-serif text-lg text-white">Staying with us?</p>
            <p className="mt-1 text-sm text-slate-500">
              Open an active booking to order to your room.
            </p>
            <Link
              href="/guest/bookings"
              className="mt-4 inline-block rounded-md bg-gold-500 px-5 py-2.5 text-sm font-semibold text-navy-900 hover:bg-gold-400"
            >
              Go to my trips
            </Link>
          </>
        ) : (
          <>
            <p className="font-serif text-lg text-white">Book a room to order</p>
            <p className="mt-1 text-sm text-slate-500">
              Room service is available to checked-in guests.
            </p>
            <Link
              href="/guest/rooms"
              className="mt-4 inline-block rounded-md bg-gold-500 px-5 py-2.5 text-sm font-semibold text-navy-900 hover:bg-gold-400"
            >
              Browse rooms
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
