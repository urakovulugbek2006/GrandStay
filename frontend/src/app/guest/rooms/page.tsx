"use client";
import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { format, addDays, differenceInCalendarDays } from "date-fns";
import { roomsApi } from "@/lib/api";
import type { RoomResponse, RoomStyle } from "@/types";
import SearchBar, { SearchValues } from "@/components/guest/SearchBar";
import RoomCard from "@/components/guest/RoomCard";
import { SkeletonGrid } from "@/components/ui/LoadingSkeleton";

function RoomsView() {
  const router = useRouter();
  const params = useSearchParams();

  const checkIn = params.get("checkIn") || format(addDays(new Date(), 1), "yyyy-MM-dd");
  const checkOut =
    params.get("checkOut") || format(addDays(new Date(), 2), "yyyy-MM-dd");
  const style = (params.get("style") as RoomStyle | null) || "";

  const [rooms, setRooms] = useState<RoomResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const nights = Math.max(1, differenceInCalendarDays(new Date(checkOut), new Date(checkIn)));
  const queryString = `?${new URLSearchParams({
    checkIn,
    checkOut,
    ...(style ? { style } : {}),
  }).toString()}`;

  const runSearch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const results = await roomsApi.search(checkIn, checkOut, style || undefined);
      setRooms(results);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Could not load rooms");
    } finally {
      setLoading(false);
    }
  }, [checkIn, checkOut, style]);

  useEffect(() => {
    runSearch();
  }, [runSearch]);

  const onSearch = ({ checkIn, checkOut, style }: SearchValues) => {
    const p = new URLSearchParams({ checkIn, checkOut });
    if (style) p.set("style", style);
    router.push(`/guest/rooms?${p.toString()}`);
  };

  return (
    <div className="mx-auto max-w-6xl px-5 py-8">
      <div className="mb-6">
        <h1 className="font-serif text-3xl text-white">Available rooms</h1>
        <p className="mt-1 text-sm text-slate-500">
          {format(new Date(checkIn), "EEE d MMM")} →{" "}
          {format(new Date(checkOut), "EEE d MMM")} · {nights}{" "}
          {nights === 1 ? "night" : "nights"}
        </p>
      </div>

      <div className="mb-8">
        <SearchBar
          initial={{ checkIn, checkOut, style }}
          submitLabel="Update"
          onSubmit={onSearch}
        />
      </div>

      {loading ? (
        <SkeletonGrid count={6} />
      ) : error ? (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-6 text-sm text-red-300">
          {error}
        </div>
      ) : rooms.length === 0 ? (
        <div className="rounded-xl border border-navy-700 bg-navy-800 p-10 text-center">
          <p className="font-serif text-lg text-white">No rooms available</p>
          <p className="mt-2 text-sm text-slate-500">
            Try different dates or another room style.
          </p>
        </div>
      ) : (
        <>
          <p className="mb-4 text-sm text-slate-500">
            {rooms.length} {rooms.length === 1 ? "room" : "rooms"} match your dates
          </p>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {rooms.map((room, i) => (
              <RoomCard key={room.id} room={room} index={i} query={queryString} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default function RoomsPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-6xl px-5 py-8"><SkeletonGrid /></div>}>
      <RoomsView />
    </Suspense>
  );
}
