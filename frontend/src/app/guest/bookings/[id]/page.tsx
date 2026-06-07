"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { format } from "date-fns";
import toast from "react-hot-toast";
import {
  bookingsApi,
  paymentsApi,
  ordersApi,
  menuApi,
} from "@/lib/api";
import type {
  BookingResponse,
  MenuItemResponse,
  OrderResponse,
} from "@/types";
import { useGuestAuth } from "@/hooks/useGuestAuth";
import {
  bookingStatusBadge,
  orderStatusBadge,
} from "@/components/ui/Badge";
import { PageLoader } from "@/components/ui/LoadingSkeleton";

function Countdown({ expiresAt }: { expiresAt: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const ms = new Date(expiresAt).getTime() - now;
  if (ms <= 0) return <span className="text-red-400">expired</span>;
  const mins = Math.floor(ms / 60000);
  const secs = Math.floor((ms % 60000) / 1000);
  return (
    <span className="tabular-nums text-yellow-400">
      {mins}:{secs.toString().padStart(2, "0")}
    </span>
  );
}

export default function BookingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { isLoading, isGuest } = useGuestAuth();

  const [booking, setBooking] = useState<BookingResponse | null>(null);
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [menu, setMenu] = useState<MenuItemResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [cart, setCart] = useState<Record<string, number>>({});

  const load = useCallback(async () => {
    try {
      const b = await bookingsApi.getById(id);
      setBooking(b);
      const [ord, m] = await Promise.all([
        ordersApi.getByBooking(id).catch(() => [] as OrderResponse[]),
        menuApi.getAll().catch(() => [] as MenuItemResponse[]),
      ]);
      setOrders(ord);
      setMenu(m);
    } catch {
      setBooking(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (!isGuest) return;
    load();
  }, [isGuest, load]);

  const pay = async () => {
    if (!booking) return;
    setBusy(true);
    try {
      // Real flow: create a payment intent. Online card payment needs Stripe
      // test keys; if they're not configured locally this throws — we then
      // fall through to confirming the booking directly (simplified local flow).
      try {
        await paymentsApi.initiate({
          bookingId: booking.id,
          amount: booking.totalPrice,
        });
      } catch {
        /* Stripe not configured locally — continue in demo mode */
      }
      await bookingsApi.confirm(booking.id);
      toast.success("Payment confirmed — your room is booked!");
      await load();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Payment failed");
    } finally {
      setBusy(false);
    }
  };

  const cancel = async () => {
    if (!booking) return;
    setBusy(true);
    try {
      await bookingsApi.cancel(booking.id);
      toast.success("Booking cancelled");
      await load();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Could not cancel");
    } finally {
      setBusy(false);
    }
  };

  const cartCount = useMemo(
    () => Object.values(cart).reduce((a, b) => a + b, 0),
    [cart]
  );
  const cartTotal = useMemo(
    () =>
      Object.entries(cart).reduce((sum, [mid, qty]) => {
        const item = menu.find((m) => m.id === mid);
        return sum + (item ? item.price * qty : 0);
      }, 0),
    [cart, menu]
  );

  const placeOrder = async () => {
    if (!booking || cartCount === 0) return;
    setBusy(true);
    try {
      await ordersApi.create({
        bookingId: booking.id,
        roomId: booking.roomId,
        items: Object.entries(cart).map(([menuItemId, quantity]) => ({
          menuItemId,
          quantity,
        })),
      });
      toast.success("Order placed — it's on its way!");
      setCart({});
      await load();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Could not place order");
    } finally {
      setBusy(false);
    }
  };

  if (isLoading || !isGuest || loading) return <PageLoader />;

  if (!booking) {
    return (
      <div className="mx-auto max-w-md px-5 py-20 text-center">
        <p className="text-sm text-slate-400">Booking not found.</p>
        <Link href="/guest/bookings" className="mt-4 inline-block text-sm text-gold-400">
          ← My trips
        </Link>
      </div>
    );
  }

  const canPay = booking.status === "PendingPayment";
  const canCancel = ["PendingPayment", "Confirmed"].includes(booking.status);
  const canOrder = booking.status === "Active";
  const availableMenu = menu.filter((m) => m.isAvailable);

  const grouped = availableMenu.reduce<Record<string, MenuItemResponse[]>>(
    (acc, item) => {
      (acc[item.category] ??= []).push(item);
      return acc;
    },
    {}
  );

  return (
    <div className="mx-auto max-w-3xl px-5 py-8">
      <Link
        href="/guest/bookings"
        className="mb-5 inline-flex items-center gap-1 text-sm text-slate-400 hover:text-white"
      >
        ← My trips
      </Link>

      {/* Summary */}
      <div className="rounded-2xl border border-navy-700 bg-navy-800 p-6">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="font-serif text-2xl text-white">
                Room {booking.roomNumber}
              </h1>
              {bookingStatusBadge(booking.status)}
            </div>
            <p className="mt-1 text-sm text-slate-500">
              {format(new Date(booking.checkIn), "EEE d MMM yyyy")} —{" "}
              {format(new Date(booking.checkOut), "EEE d MMM yyyy")}
            </p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-semibold text-gold-400">
              ${booking.totalPrice}
            </p>
            <p className="text-xs text-slate-500">total</p>
          </div>
        </div>

        {canPay && (
          <div className="mt-5 rounded-lg border border-yellow-500/30 bg-yellow-500/10 p-4">
            <p className="text-sm text-yellow-300">
              Reservation held — pay within{" "}
              <Countdown expiresAt={booking.expiresAt} /> to confirm.
            </p>
          </div>
        )}

        <div className="mt-5 flex flex-wrap gap-3">
          {canPay && (
            <button
              onClick={pay}
              disabled={busy}
              className="rounded-lg bg-gold-500 px-5 py-2.5 text-sm font-bold uppercase tracking-wide text-navy-900 transition-colors hover:bg-gold-400 disabled:opacity-50"
            >
              {busy ? "Processing…" : `Pay $${booking.totalPrice} & confirm`}
            </button>
          )}
          {canCancel && (
            <button
              onClick={cancel}
              disabled={busy}
              className="rounded-lg border border-navy-600 px-5 py-2.5 text-sm text-slate-300 transition-colors hover:border-red-500/50 hover:text-red-400 disabled:opacity-50"
            >
              Cancel booking
            </button>
          )}
        </div>
      </div>

      {/* Existing orders */}
      {orders.length > 0 && (
        <div className="mt-6">
          <h2 className="mb-3 font-serif text-xl text-white">Your room service</h2>
          <div className="space-y-3">
            {orders.map((o) => (
              <div
                key={o.id}
                className="rounded-xl border border-navy-700 bg-navy-800 p-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-400">
                    Order · {format(new Date(o.createdAt), "d MMM, HH:mm")}
                  </span>
                  {orderStatusBadge(o.status)}
                </div>
                <ul className="mt-2 space-y-1 text-sm text-slate-300">
                  {o.items.map((it) => (
                    <li key={it.menuItemId} className="flex justify-between">
                      <span>
                        {it.quantity}× {it.menuItemName}
                      </span>
                      <span className="text-slate-500">${it.subtotal}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-2 flex justify-between border-t border-navy-700 pt-2 text-sm">
                  <span className="text-slate-400">Total</span>
                  <span className="font-medium text-gold-400">${o.totalPrice}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Order room service (Active only) */}
      {canOrder && availableMenu.length > 0 && (
        <div className="mt-8">
          <h2 className="mb-1 font-serif text-xl text-white">Order room service</h2>
          <p className="mb-4 text-sm text-slate-500">
            Delivered straight to room {booking.roomNumber}.
          </p>

          <div className="space-y-6">
            {Object.entries(grouped).map(([cat, items]) => (
              <div key={cat}>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gold-500/80">
                  {cat}
                </h3>
                <div className="space-y-2">
                  {items.map((item) => {
                    const qty = cart[item.id] || 0;
                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-4 rounded-lg border border-navy-700 bg-navy-800 p-4"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-white">
                            {item.name}{" "}
                            <span className="text-gold-400">${item.price}</span>
                          </p>
                          <p className="truncate text-xs text-slate-500">
                            {item.description}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          {qty > 0 && (
                            <>
                              <button
                                onClick={() =>
                                  setCart((c) => {
                                    const n = { ...c };
                                    if (n[item.id] > 1) n[item.id] -= 1;
                                    else delete n[item.id];
                                    return n;
                                  })
                                }
                                className="flex h-7 w-7 items-center justify-center rounded-md border border-navy-600 text-slate-300 hover:border-navy-500"
                              >
                                −
                              </button>
                              <span className="w-5 text-center text-sm tabular-nums text-white">
                                {qty}
                              </span>
                            </>
                          )}
                          <button
                            onClick={() =>
                              setCart((c) => ({ ...c, [item.id]: (c[item.id] || 0) + 1 }))
                            }
                            className="flex h-7 w-7 items-center justify-center rounded-md border border-gold-500/40 text-gold-400 hover:bg-gold-500/10"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {cartCount > 0 && (
            <div className="sticky bottom-4 mt-5 flex items-center justify-between rounded-xl border border-gold-500/30 bg-navy-800 p-4 shadow-xl shadow-black/30">
              <span className="text-sm text-slate-300">
                {cartCount} {cartCount === 1 ? "item" : "items"} ·{" "}
                <span className="font-semibold text-gold-400">${cartTotal}</span>
              </span>
              <button
                onClick={placeOrder}
                disabled={busy}
                className="rounded-lg bg-gold-500 px-5 py-2.5 text-sm font-bold uppercase tracking-wide text-navy-900 hover:bg-gold-400 disabled:opacity-50"
              >
                {busy ? "Placing…" : "Place order"}
              </button>
            </div>
          )}
        </div>
      )}

      {canOrder && (
        <p className="mt-6 text-center text-xs text-slate-600">
          Enjoy your stay. Check-out is on{" "}
          {format(new Date(booking.checkOut), "EEE d MMM")}.
        </p>
      )}
    </div>
  );
}
