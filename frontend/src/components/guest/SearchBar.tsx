"use client";
import { useState } from "react";
import { format, addDays } from "date-fns";
import type { RoomStyle } from "@/types";

const STYLES: { value: "" | RoomStyle; label: string }[] = [
  { value: "", label: "Any style" },
  { value: "Standard", label: "Standard" },
  { value: "Deluxe", label: "Deluxe" },
  { value: "FamilySuite", label: "Family Suite" },
  { value: "BusinessSuite", label: "Business Suite" },
];

const today = () => format(addDays(new Date(), 1), "yyyy-MM-dd");

export interface SearchValues {
  checkIn: string;
  checkOut: string;
  style: "" | RoomStyle;
}

export default function SearchBar({
  initial,
  submitLabel = "Search rooms",
  onSubmit,
}: {
  initial?: Partial<SearchValues>;
  submitLabel?: string;
  onSubmit: (values: SearchValues) => void;
}) {
  const [checkIn, setCheckIn] = useState(initial?.checkIn || today());
  const [checkOut, setCheckOut] = useState(
    initial?.checkOut || format(addDays(new Date(), 2), "yyyy-MM-dd")
  );
  const [style, setStyle] = useState<"" | RoomStyle>(initial?.style ?? "");
  const [error, setError] = useState<string | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (checkOut <= checkIn) {
      setError("Check-out must be after check-in.");
      return;
    }
    setError(null);
    onSubmit({ checkIn, checkOut, style });
  };

  return (
    <form
      onSubmit={submit}
      className="rounded-2xl border border-navy-700 bg-navy-800/80 p-4 shadow-xl shadow-black/20 backdrop-blur"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label>Check in</label>
          <input
            type="date"
            min={today()}
            value={checkIn}
            onChange={(e) => setCheckIn(e.target.value)}
          />
        </div>
        <div>
          <label>Check out</label>
          <input
            type="date"
            min={checkIn}
            value={checkOut}
            onChange={(e) => setCheckOut(e.target.value)}
          />
        </div>
        <div>
          <label>Room style</label>
          <select value={style} onChange={(e) => setStyle(e.target.value as "" | RoomStyle)}>
            {STYLES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-end">
          <button
            type="submit"
            className="h-[42px] w-full rounded-md bg-gold-500 px-4 text-sm font-semibold uppercase tracking-wide text-navy-900 transition-colors hover:bg-gold-400"
          >
            {submitLabel}
          </button>
        </div>
      </div>
      {error && <p className="mt-2 text-xs text-red-400">{error}</p>}
    </form>
  );
}
