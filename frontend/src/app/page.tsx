"use client";
import { useEffect, useState, useCallback } from "react";
import toast from "react-hot-toast";
import { roomsApi } from "@/lib/api";
import type { RoomResponse } from "@/types";
import { roomStatusBadge } from "@/components/ui/Badge";
import { PageLoader } from "@/components/ui/LoadingSkeleton";
import { startConnection } from "@/lib/signalr";
import Link from "next/link";

const STATUS_ACCENT: Record<string, string> = {
  Available: "text-gold-500",
  Active:    "text-emerald-400",
  Reserved:  "text-blue-400",
  Cleaning:  "text-amber-400",
  OOS:       "text-red-400",
};

export default function ReceptionOverviewPage() {
  const [rooms, setRooms]   = useState<RoomResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>("All");

  const load = useCallback(() => {
    roomsApi.getAll()
      .then(setRooms)
      .catch(() => toast.error("Failed to load rooms"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    let conn: Awaited<ReturnType<typeof startConnection>> | null = null;
    const setup = async () => {
      try {
        conn = await startConnection();
        conn.on("RoomStatusUpdated", load);
      } catch { /* SignalR unavailable */ }
    };
    setup();
    return () => { conn?.off("RoomStatusUpdated"); };
  }, [load]);

  if (loading) return <PageLoader />;

  const available = rooms.filter((r) => r.status === "Available").length;
  const cleaning  = rooms.filter((r) => r.status === "Cleaning").length;
  const oos       = rooms.filter((r) => r.status === "OOS").length;
  const active    = rooms.filter((r) => r.status === "Active").length;
  const reserved  = rooms.filter((r) => r.status === "Reserved").length;

  const filters = ["All", "Available", "Active", "Reserved", "Cleaning", "OOS"];
  const displayed = filter === "All" ? rooms : rooms.filter((r) => r.status === filter);

  return (
    <div>
      {/* Header */}
      <div className="mb-8 pb-6 border-b border-navy-700 flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <span className="h-px w-6 bg-gold-500/50" />
            <span className="text-xs text-gold-500/70 tracking-widest uppercase">Live</span>
          </div>
          <h1 className="font-serif text-4xl font-light text-white">Reception Overview</h1>
        </div>
        <div className="flex items-center gap-2 text-xs text-emerald-400 mt-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          Live updates
        </div>
      </div>

      {/* Stat row */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
        {[
          { label: "Available", value: available, accent: "text-gold-500" },
          { label: "Active",    value: active,    accent: "text-emerald-400" },
          { label: "Reserved",  value: reserved,  accent: "text-blue-400" },
          { label: "Cleaning",  value: cleaning,  accent: "text-amber-400" },
          { label: "OOS",       value: oos,       accent: "text-red-400" },
        ].map((s) => (
          <div key={s.label} className="bg-navy-800 border border-navy-700 rounded-sm p-4">
            <p className="text-[10px] text-slate-600 tracking-widest uppercase mb-2">{s.label}</p>
            <p className={`font-serif text-3xl font-light ${s.accent}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Filter tabs */}
      <div className="flex items-center gap-1 mb-5 border-b border-navy-700 pb-0">
        {filters.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`text-xs px-4 py-2.5 tracking-wide transition-colors border-b-2 -mb-px ${
              filter === f
                ? "border-gold-500 text-gold-500"
                : "border-transparent text-slate-500 hover:text-slate-300"
            }`}
          >
            {f}
            {f !== "All" && (
              <span className="ml-1.5 text-slate-700">
                {rooms.filter((r) => r.status === f).length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Room table */}
      {displayed.length === 0 ? (
        <div className="text-center py-16 text-slate-600 font-light">No rooms found</div>
      ) : (
        <div className="bg-navy-800 border border-navy-700 rounded-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-navy-700">
                <th className="text-left px-5 py-3.5 text-xs text-slate-600 tracking-widest uppercase font-medium">Room</th>
                <th className="text-left px-5 py-3.5 text-xs text-slate-600 tracking-widest uppercase font-medium">Style</th>
                <th className="text-left px-5 py-3.5 text-xs text-slate-600 tracking-widest uppercase font-medium">Floor</th>
                <th className="text-left px-5 py-3.5 text-xs text-slate-600 tracking-widest uppercase font-medium">Capacity</th>
                <th className="text-left px-5 py-3.5 text-xs text-slate-600 tracking-widest uppercase font-medium">Status</th>
                <th className="text-left px-5 py-3.5 text-xs text-slate-600 tracking-widest uppercase font-medium">Price/night</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-700">
              {displayed.map((room) => (
                <tr key={room.id} className="hover:bg-navy-700/30 transition-colors group">
                  <td className="px-5 py-3.5">
                    <span className="font-serif text-base text-white">{room.roomNumber}</span>
                  </td>
                  <td className="px-5 py-3.5 text-slate-400 font-light">{room.style}</td>
                  <td className="px-5 py-3.5 text-slate-500 font-light">{room.floor}</td>
                  <td className="px-5 py-3.5 text-slate-500 font-light">{room.capacity}</td>
                  <td className="px-5 py-3.5">
                    <span className={`text-xs font-medium ${STATUS_ACCENT[room.status] ?? "text-slate-400"}`}>
                      {room.status}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-slate-400 font-light">${room.pricePerNight}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
