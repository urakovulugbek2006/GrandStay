"use client";
import { useEffect, useState, useCallback } from "react";
import { format } from "date-fns";
import toast from "react-hot-toast";
import { ticketsApi } from "@/lib/api";
import type { TicketResponse } from "@/types";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import { SkeletonRow } from "@/components/ui/LoadingSkeleton";
import { startConnection } from "@/lib/signalr";
import { useAuthStore } from "@/store/authStore";

const PRIORITIES = ["Low", "Normal", "High", "Critical"];

const PRIORITY_ACCENT: Record<string, string> = {
  Low:      "text-slate-400 border-slate-700",
  Normal:   "text-blue-400 border-blue-700/40",
  High:     "text-amber-400 border-amber-700/40",
  Critical: "text-red-400 border-red-700/40",
};

const STATUS_ACCENT: Record<string, string> = {
  Open:       "text-amber-400",
  InProgress: "text-blue-400",
  Resolved:   "text-emerald-400",
};

const STATUS_DOT: Record<string, string> = {
  Open:       "bg-amber-400",
  InProgress: "bg-blue-400 animate-pulse",
  Resolved:   "bg-emerald-400",
};

export default function MaintenancePage() {
  const { user } = useAuthStore();
  const isManager = user?.role === "Manager";

  const [tickets, setTickets]     = useState<TicketResponse[]>([]);
  const [loading, setLoading]     = useState(true);
  const [resolving, setResolving] = useState<string | null>(null);
  const [createModal, setCreateModal] = useState(false);
  const [creating, setCreating]   = useState(false);
  const [createForm, setCreateForm] = useState({
    roomId: "",
    description: "",
    priority: "Normal",
    estimatedMins: 60,
  });

  const load = useCallback(() => {
    ticketsApi.getActive()
      .then(setTickets)
      .catch(() => toast.error("Failed to load tickets"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    let conn: Awaited<ReturnType<typeof startConnection>> | null = null;
    const setup = async () => {
      try {
        conn = await startConnection();
        conn.on("TicketCreated", load);
        conn.on("TicketResolved", load);
      } catch { /* SignalR unavailable */ }
    };
    setup();
    return () => {
      conn?.off("TicketCreated");
      conn?.off("TicketResolved");
    };
  }, [load]);

  const openCount     = tickets.filter((t) => t.status === "Open").length;
  const inProgCount   = tickets.filter((t) => t.status === "InProgress").length;
  const resolvedCount = tickets.filter((t) => t.status === "Resolved").length;

  return (
    <div>
      {/* Header */}
      <div className="mb-8 pb-6 border-b border-navy-700 flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <span className="h-px w-6 bg-gold-500/50" />
            <span className="text-xs text-gold-500/70 tracking-widest uppercase">Maintenance</span>
          </div>
          <h1 className="font-serif text-4xl font-light text-white">Tickets</h1>
          <p className="text-slate-600 text-sm mt-1 font-light">
            {openCount + inProgCount} active · {resolvedCount} resolved
          </p>
        </div>
        <button
          onClick={() => setCreateModal(true)}
          className="mt-2 bg-gold-500 hover:bg-gold-400 text-navy-900 text-xs font-semibold tracking-widest uppercase px-5 py-2.5 rounded-sm transition-colors"
        >
          + New Ticket
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        {[
          { label: "Open",        value: openCount,     accent: "text-amber-400" },
          { label: "In Progress", value: inProgCount,   accent: "text-blue-400" },
          { label: "Resolved",    value: resolvedCount, accent: "text-emerald-400" },
        ].map((s) => (
          <div key={s.label} className="bg-navy-800 border border-navy-700 rounded-sm p-5">
            <p className="text-[10px] text-slate-600 tracking-widest uppercase mb-2">{s.label}</p>
            <p className={`font-serif text-4xl font-light ${s.accent}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Tickets list */}
      {loading ? (
        <div className="bg-navy-800 border border-navy-700 rounded-sm overflow-hidden">
          {[...Array(3)].map((_, i) => <SkeletonRow key={i} />)}
        </div>
      ) : tickets.length === 0 ? (
        <div className="text-center py-20 text-slate-600 font-light">No maintenance tickets</div>
      ) : (
        <div className="space-y-2">
          {tickets.map((ticket) => (
            <div
              key={ticket.id}
              className="bg-navy-800 border border-navy-700 rounded-sm px-5 py-4 flex items-center gap-5 hover:bg-navy-700/30 transition-colors"
            >
              {/* Status dot */}
              <span className={`w-2 h-2 rounded-full shrink-0 ${STATUS_DOT[ticket.status] ?? "bg-slate-500"}`} />

              {/* Main info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3 mb-1">
                  <span className="font-serif text-base text-white">Room {ticket.roomId?.slice(0, 6)}</span>
                  <span className={`text-xs border rounded-sm px-2 py-0.5 font-light ${PRIORITY_ACCENT[ticket.priority] ?? "text-slate-400 border-slate-700"}`}>
                    {ticket.priority}
                  </span>
                </div>
                <p className="text-sm text-slate-500 font-light truncate">{ticket.description}</p>
              </div>

              {/* Status & time */}
              <div className="text-right shrink-0">
                <p className={`text-xs font-medium ${STATUS_ACCENT[ticket.status] ?? "text-slate-400"}`}>
                  {ticket.status}
                </p>
                <p className="text-xs text-slate-700 font-light mt-1">
                  {format(new Date(ticket.createdAt), "d MMM · HH:mm")}
                </p>
              </div>

              {/* Action */}
              {ticket.status !== "Resolved" && (
                <button
                  disabled={resolving === ticket.id}
                  onClick={async () => {
                    setResolving(ticket.id);
                    try {
                      await ticketsApi.resolve(ticket.id);
                      toast.success("Ticket resolved");
                      load();
                    } catch {
                      toast.error("Failed to resolve");
                    } finally {
                      setResolving(null);
                    }
                  }}
                  className="text-xs text-gold-500 hover:text-gold-400 border border-gold-500/30 hover:border-gold-500/60 px-3 py-1.5 rounded-sm transition-colors disabled:opacity-40 shrink-0"
                >
                  {resolving === ticket.id ? "…" : "Resolve"}
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Create ticket modal */}
      <Modal open={createModal} onClose={() => setCreateModal(false)} title="New Maintenance Ticket">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setCreating(true);
            try {
              await ticketsApi.create(createForm);
              toast.success("Ticket created");
              setCreateModal(false);
              setCreateForm({ roomId: "", description: "", priority: "Normal", estimatedMins: 60 });
              load();
            } catch {
              toast.error("Failed to create ticket");
            } finally {
              setCreating(false);
            }
          }}
          className="space-y-4"
        >
          <div>
            <label>Room ID</label>
            <input
              type="text"
              value={createForm.roomId}
              onChange={(e) => setCreateForm((f) => ({ ...f, roomId: e.target.value }))}
              placeholder="Room ID"
              required
            />
          </div>
          <div>
            <label>Description</label>
            <textarea
              value={createForm.description}
              onChange={(e) => setCreateForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Describe the issue…"
              rows={3}
              required
            />
          </div>
          <div>
            <label>Priority</label>
            <select
              value={createForm.priority}
              onChange={(e) => setCreateForm((f) => ({ ...f, priority: e.target.value }))}
            >
              {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <div>
            <label>Estimated time (minutes)</label>
            <input
              type="number"
              value={createForm.estimatedMins}
              onChange={(e) => setCreateForm((f) => ({ ...f, estimatedMins: Number(e.target.value) }))}
              min={5}
              required
            />
          </div>
          <div className="flex gap-3 justify-end">
            <Button variant="ghost" type="button" onClick={() => setCreateModal(false)}>Cancel</Button>
            <Button type="submit" loading={creating}>Create Ticket</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
