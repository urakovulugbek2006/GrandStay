"use client";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { roomsApi, cleaningApi, ticketsApi, ordersApi } from "@/lib/api";
import type { RoomResponse, CleaningLogResponse, TicketResponse, OrderResponse } from "@/types";
import { PageLoader } from "@/components/ui/LoadingSkeleton";

function StatCard({
  label,
  value,
  sub,
  accent,
}: {
  label: string;
  value: number | string;
  sub?: string;
  accent?: string;
}) {
  return (
    <div className="bg-navy-800 border border-navy-700 rounded-sm p-5">
      <p className="text-xs text-slate-600 tracking-widest uppercase font-medium mb-3">{label}</p>
      <p className={`font-serif text-4xl font-light ${accent ?? "text-white"}`}>{value}</p>
      {sub && <p className="text-xs text-slate-600 mt-2 font-light">{sub}</p>}
    </div>
  );
}

const STATUS_COLORS: Record<string, string> = {
  Available: "bg-gold-500",
  Active:    "bg-emerald-500",
  Cleaning:  "bg-amber-500",
  Reserved:  "bg-blue-500",
  OOS:       "bg-red-500",
  Archived:  "bg-slate-600",
};

export default function ManagerOverviewPage() {
  const [rooms, setRooms]     = useState<RoomResponse[]>([]);
  const [cleaning, setCleaning] = useState<CleaningLogResponse[]>([]);
  const [tickets, setTickets] = useState<TicketResponse[]>([]);
  const [orders, setOrders]   = useState<OrderResponse[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      roomsApi.getAll().then(setRooms).catch(() => {}),
      cleaningApi.getActive().then(setCleaning).catch(() => {}),
      ticketsApi.getActive().then(setTickets).catch(() => {}),
      ordersApi.getActive().then(setOrders).catch(() => {}),
    ]).finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader />;

  const available   = rooms.filter((r) => r.status === "Available").length;
  const activeRooms = rooms.filter((r) => r.status === "Active").length;
  const openTickets = tickets.filter((t) => t.status !== "Resolved").length;
  const activeOrders = orders.filter((o) => o.status !== "Delivered").length;

  return (
    <div>
      {/* Header */}
      <div className="mb-8 pb-6 border-b border-navy-700">
        <div className="flex items-center gap-3 mb-2">
          <span className="h-px w-6 bg-gold-500/50" />
          <span className="text-xs text-gold-500/70 tracking-widest uppercase">Overview</span>
        </div>
        <h1 className="font-serif text-4xl font-light text-white">Manager Dashboard</h1>
        <p className="text-slate-600 text-sm mt-1 font-light">Hotel operations at a glance</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
        <StatCard label="Available Rooms"  value={available}   accent="text-gold-500" sub={`of ${rooms.length} total`} />
        <StatCard label="Active Stays"     value={activeRooms} accent="text-emerald-400" />
        <StatCard label="Cleaning Jobs"    value={cleaning.length} accent="text-amber-400" />
        <StatCard label="Open Tickets"     value={openTickets} accent="text-red-400" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

        {/* Room breakdown */}
        <div className="bg-navy-800 border border-navy-700 rounded-sm p-6">
          <h2 className="font-serif text-xl font-light text-white mb-5">Room Status</h2>
          <div className="space-y-3">
            {["Available", "Active", "Cleaning", "Reserved", "OOS", "Archived"].map((status) => {
              const count = rooms.filter((r) => r.status === status).length;
              const pct = rooms.length > 0 ? Math.round((count / rooms.length) * 100) : 0;
              return (
                <div key={status}>
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="text-slate-400 font-light">{status}</span>
                    <span className="text-slate-600 text-xs">{count} · {pct}%</span>
                  </div>
                  <div className="h-1 bg-navy-700 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${STATUS_COLORS[status] ?? "bg-slate-500"}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Kitchen orders */}
        <div className="bg-navy-800 border border-navy-700 rounded-sm p-6">
          <h2 className="font-serif text-xl font-light text-white mb-5">Kitchen Orders</h2>
          <div className="space-y-2">
            {[
              { status: "Received",       color: "text-blue-400",    dot: "bg-blue-400" },
              { status: "Preparing",      color: "text-amber-400",   dot: "bg-amber-400" },
              { status: "OutForDelivery", color: "text-purple-400",  dot: "bg-purple-400" },
              { status: "Delivered",      color: "text-emerald-400", dot: "bg-emerald-400" },
            ].map(({ status, color, dot }) => {
              const count = orders.filter((o) => o.status === status).length;
              return (
                <div key={status} className="flex items-center justify-between py-2.5 border-b border-navy-700 last:border-0">
                  <div className="flex items-center gap-2.5">
                    <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
                    <span className="text-slate-400 text-sm font-light">{status}</span>
                  </div>
                  <span className={`font-serif text-2xl font-light ${color}`}>{count}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Active orders */}
        <div className="bg-navy-800 border border-navy-700 rounded-sm p-6">
          <h2 className="font-serif text-xl font-light text-white mb-5">Active Orders</h2>
          <div className="flex items-baseline gap-3">
            <span className="font-serif text-6xl font-light text-gold-500">{activeOrders}</span>
            <span className="text-slate-600 text-sm font-light">in progress</span>
          </div>
          <p className="text-slate-600 text-xs mt-4 font-light">Orders not yet delivered</p>
        </div>

        {/* Cleaning */}
        <div className="bg-navy-800 border border-navy-700 rounded-sm p-6">
          <h2 className="font-serif text-xl font-light text-white mb-5">Housekeeping</h2>
          <div className="flex items-baseline gap-3">
            <span className="font-serif text-6xl font-light text-amber-400">{cleaning.length}</span>
            <span className="text-slate-600 text-sm font-light">active jobs</span>
          </div>
          <p className="text-slate-600 text-xs mt-4 font-light">Rooms currently being serviced</p>
        </div>

      </div>
    </div>
  );
}
