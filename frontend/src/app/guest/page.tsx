"use client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import SearchBar, { SearchValues } from "@/components/guest/SearchBar";
import RoomVisual from "@/components/guest/RoomVisual";
import type { RoomStyle } from "@/types";

const STYLE_CARDS: { style: RoomStyle; title: string; blurb: string; from: string }[] = [
  { style: "Standard", title: "Standard", blurb: "Calm, comfortable rooms for the easy traveller.", from: "$129" },
  { style: "Deluxe", title: "Deluxe", blurb: "More space, soaking tubs, and a city or garden view.", from: "$179" },
  { style: "FamilySuite", title: "Family Suite", blurb: "Room to spread out — kitchenette, balcony, and beds for all.", from: "$249" },
  { style: "BusinessSuite", title: "Business Suite", blurb: "A desk, fast WiFi, and express check-in for working stays.", from: "$299" },
];

export default function GuestHome() {
  const router = useRouter();

  const goSearch = ({ checkIn, checkOut, style }: SearchValues) => {
    const params = new URLSearchParams({ checkIn, checkOut });
    if (style) params.set("style", style);
    router.push(`/guest/rooms?${params.toString()}`);
  };

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-navy-800 via-navy-900 to-navy-900" />
        <div
          className="absolute inset-0 opacity-[0.05]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(245,158,11,0.8) 1px, transparent 1px), linear-gradient(90deg, rgba(245,158,11,0.8) 1px, transparent 1px)",
            backgroundSize: "64px 64px",
          }}
        />
        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-gold-500/10 blur-3xl" />

        <div className="relative mx-auto max-w-6xl px-5 pb-10 pt-16 sm:pt-24">
          <div className="mb-6 flex items-center gap-3">
            <span className="h-px w-10 bg-gold-500/50" />
            <span className="text-xs uppercase tracking-[0.3em] text-gold-500/80">
              Welcome to GrandStay
            </span>
          </div>
          <h1 className="max-w-2xl font-serif text-4xl font-light leading-tight text-white sm:text-6xl">
            Stay a little<br />
            <span className="text-gold-400">grander.</span>
          </h1>
          <p className="mt-5 max-w-md text-base font-light leading-relaxed text-slate-400">
            Find your room, book in seconds, and let room service come to you.
            Pick your dates to see what&apos;s available.
          </p>

          <div className="mt-9 max-w-4xl">
            <SearchBar onSubmit={goSearch} />
          </div>
        </div>
      </section>

      {/* Room styles */}
      <section className="mx-auto max-w-6xl px-5 py-16">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <h2 className="font-serif text-2xl text-white">Our rooms</h2>
            <p className="mt-1 text-sm text-slate-500">
              Four ways to stay, each with its own character.
            </p>
          </div>
          <Link
            href="/guest/rooms"
            className="hidden text-sm font-medium text-gold-500 hover:text-gold-400 sm:block"
          >
            Browse all →
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {STYLE_CARDS.map((c, i) => (
            <Link
              key={c.style}
              href={`/guest/rooms?style=${c.style}`}
              className="group overflow-hidden rounded-xl border border-navy-700 bg-navy-800 transition-all hover:-translate-y-0.5 hover:border-navy-500"
            >
              <RoomVisual style={c.style} seed={i} className="h-36 w-full" />
              <div className="p-5">
                <div className="flex items-baseline justify-between">
                  <h3 className="font-serif text-lg text-white">{c.title}</h3>
                  <span className="text-sm text-slate-500">
                    from <span className="text-gold-400">{c.from}</span>
                  </span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  {c.blurb}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Dining strip */}
      <section className="border-t border-navy-700/60 bg-navy-900">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-5 py-16 md:grid-cols-2">
          <div>
            <span className="text-xs uppercase tracking-[0.3em] text-gold-500/80">
              In-room dining
            </span>
            <h2 className="mt-3 font-serif text-3xl text-white">
              Room service, on your schedule
            </h2>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-400">
              From a Grand Breakfast Platter to a late-night club sandwich —
              order from your room during your stay and track it from
              kitchen to door.
            </p>
            <Link
              href="/guest/dining"
              className="mt-6 inline-block rounded-md border border-gold-500/40 px-5 py-2.5 text-sm font-medium text-gold-400 transition-colors hover:bg-gold-500/10"
            >
              View the menu
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {["Breakfast", "Mains", "Desserts", "Drinks"].map((cat, i) => (
              <div
                key={cat}
                className="rounded-xl border border-navy-700 bg-navy-800 p-5"
              >
                <div
                  className="mb-3 h-1 w-8 rounded-full"
                  style={{
                    background: ["#fbbf24", "#34d399", "#f472b6", "#60a5fa"][i],
                  }}
                />
                <p className="font-serif text-white">{cat}</p>
                <p className="mt-1 text-xs text-slate-500">Freshly prepared</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
