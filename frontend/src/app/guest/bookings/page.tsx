"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { bookingsApi } from "@/lib/api";
import type { BookingResponse } from "@/types";
import { useGuestAuth } from "@/hooks/useGuestAuth";
import { bookingStatusBadge } from "@/components/ui/Badge";
import { PageLoader, SkeletonCard } from "@/components/ui/LoadingSkeleton";

export default function MyTripsPage() {
  const { user, isLoading, isGuest } = useGuestAuth();
  const [bookings, setBookings] = useState<BookingResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isGuest || !user) return;
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const list = await bookingsApi.getByGuest(user.id);
        if (active)
          setBookings(
            [...list].sort(
              (a, b) =>
                new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
            )
          );
      } catch (e: unknown) {
        if (active) setError(e instanceof Error ? e.message : "Could not load trips");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [isGuest, user]);

  if (isLoading || !isGuest) return <PageLoader />;

  return (
    <div className="mx-auto max-w-4xl px-5 py-8">
      <div className="mb-6 flex items-end justify-between">
        <div>
          <h1 className="font-serif text-3xl text-white">My trips</h1>
          <p className="mt-1 text-sm text-slate-500">
            Your reservations, past and upcoming.
          </p>
        </div>
        <Link
          href="/guest/rooms"
          className="rounded-md bg-gold-500 px-4 py-2 text-sm font-semibold text-navy-900 hover:bg-gold-400"
        >
          Book a room
        </Link>
      </div>

      {loading ? (
        <div className="space-y-3">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : error ? (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-6 text-sm text-red-300">
          {error}
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-xl border border-navy-700 bg-navy-800 p-10 text-center">
          <p className="font-serif text-lg text-white">No trips yet</p>
          <p className="mt-2 text-sm text-slate-500">
            When you book a room it will appear here.
          </p>
          <Link
            href="/guest/rooms"
            className="mt-5 inline-block rounded-md border border-gold-500/40 px-5 py-2.5 text-sm text-gold-400 hover:bg-gold-500/10"
          >
            Browse rooms
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {bookings.map((b) => (
            <Link
              key={b.id}
              href={`/guest/bookings/${b.id}`}
              className="block rounded-xl border border-navy-700 bg-navy-800 p-5 transition-colors hover:border-navy-500"
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-3">
                    <h3 className="font-serif text-lg text-white">
                      Room {b.roomNumber}
                    </h3>
                    {bookingStatusBadge(b.status)}
                  </div>
                  <p className="mt-1 text-sm text-slate-500">
                    {format(new Date(b.checkIn), "d MMM")} —{" "}
                    {format(new Date(b.checkOut), "d MMM yyyy")}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-semibold text-gold-400">
                    ${b.totalPrice}
                  </p>
                  {b.status === "PendingPayment" && (
                    <p className="mt-0.5 text-xs text-yellow-400">Payment due</p>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
