"use client";
import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { format, addDays, differenceInCalendarDays } from "date-fns";
import toast from "react-hot-toast";
import { roomsApi, bookingsApi } from "@/lib/api";
import type { RoomResponse } from "@/types";
import { useAuthStore } from "@/store/authStore";
import RoomVisual, { styleLabel } from "@/components/guest/RoomVisual";
import { PageLoader } from "@/components/ui/LoadingSkeleton";

const FEATURES: Record<string, string[]> = {
  Standard: ["King bed", "Rain shower", "32\" smart TV", "Free WiFi", "Coffee machine"],
  Deluxe: ["King bed", "Soaking tub", "Mini bar", "55\" TV", "Nespresso station", "Lounge sofa"],
  FamilySuite: ["Two king beds", "Full kitchenette", "Living area", "Private balcony", "65\" TV"],
  BusinessSuite: ["Work desk", "Express check-in", "Fibre WiFi", "Meeting area", "Printer access"],
};

function RoomDetail() {
  const { id } = useParams<{ id: string }>();
  const params = useSearchParams();
  const router = useRouter();
  const { user, isLoading } = useAuthStore();
  const isGuest = !!user && user.role === "Client";

  const checkIn = params.get("checkIn") || format(addDays(new Date(), 1), "yyyy-MM-dd");
  const checkOut =
    params.get("checkOut") || format(addDays(new Date(), 2), "yyyy-MM-dd");
  const nights = Math.max(
    1,
    differenceInCalendarDays(new Date(checkOut), new Date(checkIn))
  );

  const [room, setRoom] = useState<RoomResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [booking, setBooking] = useState(false);

  useEffect(() => {
    if (isLoading) return;
    if (!isGuest) {
      setLoading(false);
      return;
    }
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const r = await roomsApi.getById(id);
        if (active) setRoom(r);
      } catch (e: unknown) {
        if (active) setError(e instanceof Error ? e.message : "Could not load room");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [id, isGuest, isLoading]);

  const handleBook = async () => {
    setBooking(true);
    try {
      const created = await bookingsApi.create({
        roomId: id,
        checkIn: new Date(checkIn).toISOString(),
        checkOut: new Date(checkOut).toISOString(),
      });
      toast.success("Reserved! Complete payment to confirm.");
      router.push(`/guest/bookings/${created.id}`);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Could not create booking");
    } finally {
      setBooking(false);
    }
  };

  if (isLoading || loading) return <PageLoader />;

  if (!isGuest) {
    const here = `/guest/rooms/${id}?checkIn=${checkIn}&checkOut=${checkOut}`;
    return (
      <div className="mx-auto max-w-md px-5 py-20 text-center">
        <h1 className="font-serif text-2xl text-white">Sign in to view this room</h1>
        <p className="mt-2 text-sm text-slate-500">
          Create an account or sign in to see full details and book.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            href={`/guest/login?next=${encodeURIComponent(here)}`}
            className="rounded-md bg-gold-500 px-5 py-2.5 text-sm font-semibold text-navy-900 hover:bg-gold-400"
          >
            Sign in
          </Link>
          <Link
            href="/guest/register"
            className="rounded-md border border-navy-600 px-5 py-2.5 text-sm text-slate-200 hover:border-navy-500"
          >
            Create account
          </Link>
        </div>
      </div>
    );
  }

  if (error || !room) {
    return (
      <div className="mx-auto max-w-md px-5 py-20 text-center">
        <p className="text-sm text-red-300">{error || "Room not found"}</p>
        <Link href="/guest/rooms" className="mt-4 inline-block text-sm text-gold-400">
          ← Back to rooms
        </Link>
      </div>
    );
  }

  const total = room.pricePerNight * nights;
  const features = FEATURES[room.style] || [];
  const statusBadge: Record<string, { label: string; className: string }> = {
  Available: { label: "Available",     className: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30" },
  Cleaning:  { label: "Cleaning",      className: "bg-amber-500/20  text-amber-400  border-amber-500/30"  },
  Reserved:  { label: "Reserved",      className: "bg-blue-500/20   text-blue-400   border-blue-500/30"   },
  Active:    { label: "Occupied",      className: "bg-red-500/20    text-red-400    border-red-500/30"    },
  OOS:       { label: "Out of Service",className: "bg-slate-500/20  text-slate-400  border-slate-500/30" },
};

  return (
    <div className="mx-auto max-w-5xl px-5 py-8">
      <Link
        href="/guest/rooms"
        className="mb-5 inline-flex items-center gap-1 text-sm text-slate-400 hover:text-white"
      >
        ← All rooms
      </Link>

      <RoomVisual style={room.style} className="h-56 w-full rounded-2xl sm:h-72" />

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_320px]">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="font-serif text-3xl text-white">
              {styleLabel(room.style)}
            </h1>
            <span className="rounded-full border border-navy-600 px-3 py-0.5 text-xs text-slate-400">
              Room {room.roomNumber}
            </span>
              {room.status && statusBadge[room.status] && (
              <span className={`rounded-full border px-3 py-0.5 text-xs font-medium ${statusBadge[room.status].className}`}>
                {statusBadge[room.status].label}
              </span>
                )}
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Floor {room.floor} · Sleeps {room.capacity} ·{" "}
            {room.isSmokingAllowed ? "Smoking" : "Non-smoking"}
          </p>

          <p className="mt-5 leading-relaxed text-slate-300">{room.description}</p>

          <h2 className="mt-8 mb-3 text-sm font-semibold uppercase tracking-wider text-slate-400">
            In this room
          </h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {features.map((f) => (
              <div
                key={f}
                className="flex items-center gap-2 rounded-lg border border-navy-700 bg-navy-800 px-3 py-2 text-sm text-slate-300"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-gold-500" />
                {f}
              </div>
            ))}
          </div>
        </div>

        {/* Booking card */}
        <div className="h-fit rounded-2xl border border-navy-700 bg-navy-800 p-6 lg:sticky lg:top-20">
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-semibold text-gold-400">
              ${room.pricePerNight}
            </span>
            <span className="text-sm text-slate-500">per night</span>
          </div>

          <div className="my-5 space-y-2 border-y border-navy-700 py-4 text-sm">
            <div className="flex justify-between text-slate-400">
              <span>Check in</span>
              <span className="text-slate-200">
                {format(new Date(checkIn), "EEE d MMM yyyy")}
              </span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Check out</span>
              <span className="text-slate-200">
                {format(new Date(checkOut), "EEE d MMM yyyy")}
              </span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>
                ${room.pricePerNight} × {nights} {nights === 1 ? "night" : "nights"}
              </span>
              <span className="text-slate-200">${total}</span>
            </div>
          </div>

          <div className="mb-5 flex items-baseline justify-between">
            <span className="font-medium text-white">Total</span>
            <span className="text-xl font-semibold text-white">${total}</span>
          </div>

          <button
            onClick={handleBook}
            disabled={booking}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-gold-500 py-3 text-sm font-bold uppercase tracking-widest text-navy-900 transition-colors hover:bg-gold-400 disabled:opacity-50"
          >
            {booking ? "Reserving…" : "Reserve now"}
          </button>
          <p className="mt-3 text-center text-xs text-slate-500">
            You have 10 minutes to pay and confirm your reservation.
          </p>
        </div>
      </div>
    </div>
  );
}

export default function RoomDetailPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <RoomDetail />
    </Suspense>
  );
}
