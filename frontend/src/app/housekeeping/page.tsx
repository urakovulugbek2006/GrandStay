"use client";
import { useEffect, useState, useCallback } from "react";
import { format } from "date-fns";
import toast from "react-hot-toast";
import { cleaningApi, roomsApi } from "@/lib/api";
import type { CleaningLogResponse, RoomResponse } from "@/types";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import { SkeletonRow } from "@/components/ui/LoadingSkeleton";
import { startConnection } from "@/lib/signalr";
import { useAuthStore } from "@/store/authStore";

function cleanStatusVariant(status: string): "yellow" | "blue" | "green" | "gray" {
  switch (status) {
    case "BeingCleaned": return "yellow";
    case "Clean":        return "blue";
    case "Completed":    return "green";
    default:             return "gray";
  }
}

function StatusDot({ status }: { status: string }) {
  const cls =
    status === "BeingCleaned" ? "bg-amber-400 animate-pulse" :
    status === "Clean"        ? "bg-blue-400" :
    status === "Completed"    ? "bg-emerald-400" : "bg-slate-500";
  return <span className={`inline-block w-2 h-2 rounded-full ${cls}`} />;
}

export default function HousekeepingPage() {
  const { user } = useAuthStore();
  const isManager = user?.role === "Manager" || user?.role === "Receptionist";

  const [logs, setLogs]               = useState<CleaningLogResponse[]>([]);
  const [cleaningRooms, setCleaningRooms] = useState<RoomResponse[]>([]);
  const [loading, setLoading]         = useState(true);
  const [assignModal, setAssignModal] = useState(false);
  const [assigning, setAssigning]     = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [assignForm, setAssignForm]   = useState({ roomId: "", staffId: "" });

  const load = useCallback(() => {
    const roomsCall = isManager
      ? roomsApi.getAll("Cleaning").catch(() => [] as RoomResponse[])
      : Promise.resolve([] as RoomResponse[]);

    Promise.all([cleaningApi.getActive(), roomsCall])
      .then(([active, rooms]) => {
        setLogs(active);
        setCleaningRooms(rooms);
      })
      .catch(() => toast.error("Failed to load assignments"))
      .finally(() => setLoading(false));
  }, [isManager]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    let conn: Awaited<ReturnType<typeof startConnection>> | null = null;
    const setup = async () => {
      try {
        conn = await startConnection();
        conn.on("RoomStatusUpdated", load);
        conn.on("CleaningStarted", load);
        conn.on("CleaningCompleted", load);
      } catch { /* SignalR unavailable */ }
    };
    setup();
    return () => {
      conn?.off("RoomStatusUpdated");
      conn?.off("CleaningStarted");
      conn?.off("CleaningCompleted");
    };
  }, [load]);

  return (
    <div>
      {/* Header */}
      <div className="mb-8 pb-6 border-b border-navy-700 flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <span className="h-px w-6 bg-gold-500/50" />
            <span className="text-xs text-gold-500/70 tracking-widest uppercase">Housekeeping</span>
          </div>
          <h1 className="font-serif text-4xl font-light text-white">Cleaning Jobs</h1>
          <p className="text-slate-600 text-sm mt-1 font-light">
            {logs.length} active assignment{logs.length !== 1 ? "s" : ""}
          </p>
        </div>
        {isManager && (
          <button
            onClick={() => setAssignModal(true)}
            className="mt-2 bg-gold-500 hover:bg-gold-400 text-navy-900 text-xs font-semibold tracking-widest uppercase px-5 py-2.5 rounded-sm transition-colors"
          >
            + Assign Job
          </button>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        {[
          { label: "Being Cleaned", value: logs.filter((l) => l.status === "BeingCleaned").length, accent: "text-amber-400" },
          { label: "Clean",         value: logs.filter((l) => l.status === "Clean").length,         accent: "text-blue-400" },
          { label: "Completed",     value: logs.filter((l) => l.status === "Completed").length,     accent: "text-emerald-400" },
        ].map((s) => (
          <div key={s.label} className="bg-navy-800 border border-navy-700 rounded-sm p-5">
            <p className="text-[10px] text-slate-600 tracking-widest uppercase mb-2">{s.label}</p>
            <p className={`font-serif text-4xl font-light ${s.accent}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Table */}
      {loading ? (
        <div className="bg-navy-800 border border-navy-700 rounded-sm overflow-hidden">
          {[...Array(4)].map((_, i) => <SkeletonRow key={i} />)}
        </div>
      ) : logs.length === 0 ? (
        <div className="text-center py-20 text-slate-600 font-light">No active cleaning assignments</div>
      ) : (
        <div className="bg-navy-800 border border-navy-700 rounded-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-navy-700">
                <th className="text-left px-5 py-3.5 text-xs text-slate-600 tracking-widest uppercase font-medium">Room</th>
                <th className="text-left px-5 py-3.5 text-xs text-slate-600 tracking-widest uppercase font-medium">Staff</th>
                <th className="text-left px-5 py-3.5 text-xs text-slate-600 tracking-widest uppercase font-medium">Status</th>
                <th className="text-left px-5 py-3.5 text-xs text-slate-600 tracking-widest uppercase font-medium">Assigned</th>
                <th className="text-left px-5 py-3.5 text-xs text-slate-600 tracking-widest uppercase font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-700">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-navy-700/20 transition-colors">
                  <td className="px-5 py-4">
                    <span className="font-serif text-base text-white">{log.roomId}</span>
                  </td>
                  <td className="px-5 py-4 text-slate-400 font-light text-xs">{log.staffId}</td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <StatusDot status={log.status} />
                      <span className="text-slate-300 font-light text-xs">{log.status}</span>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-slate-600 text-xs font-light">
                    {format(new Date(log.assignedAt), "d MMM · HH:mm")}
                  </td>
                  <td className="px-5 py-4">
                    {log.status === "BeingCleaned" && (
                      <button
                        disabled={actionLoading === log.id}
                        onClick={async () => {
                          setActionLoading(log.id);
                          try {
                            await cleaningApi.complete(log.id);
                            toast.success("Marked as complete");
                            load();
                          } catch {
                            toast.error("Failed to update");
                          } finally {
                            setActionLoading(null);
                          }
                        }}
                        className="text-xs text-gold-500 hover:text-gold-400 border border-gold-500/30 hover:border-gold-500/60 px-3 py-1.5 rounded-sm transition-colors disabled:opacity-40"
                      >
                        {actionLoading === log.id ? "…" : "Complete"}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Assign modal */}
      <Modal open={assignModal} onClose={() => setAssignModal(false)} title="Assign Cleaning Job">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setAssigning(true);
            try {
              await cleaningApi.assign(assignForm.roomId, assignForm.staffId);
              toast.success("Job assigned");
              setAssignModal(false);
              setAssignForm({ roomId: "", staffId: "" });
              load();
            } catch {
              toast.error("Failed to assign");
            } finally {
              setAssigning(false);
            }
          }}
          className="space-y-4"
        >
          <div>
            <label>Room</label>
            <select
              value={assignForm.roomId}
              onChange={(e) => setAssignForm((f) => ({ ...f, roomId: e.target.value }))}
              required
            >
              <option value="">Select a room…</option>
              {cleaningRooms.map((r) => (
                <option key={r.id} value={r.id}>
                  Room {r.roomNumber} — Floor {r.floor}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label>Staff ID</label>
            <input
              type="text"
              value={assignForm.staffId}
              onChange={(e) => setAssignForm((f) => ({ ...f, staffId: e.target.value }))}
              placeholder="Staff member ID"
              required
            />
          </div>
          <div className="flex gap-3 justify-end">
            <Button variant="ghost" type="button" onClick={() => setAssignModal(false)}>Cancel</Button>
            <Button type="submit" loading={assigning}>Assign</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
