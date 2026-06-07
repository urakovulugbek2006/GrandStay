"use client";
import { useEffect, useState, useCallback } from "react";
import { format } from "date-fns";
import toast from "react-hot-toast";
import { ordersApi } from "@/lib/api";
import type { OrderResponse, OrderStatus } from "@/types";
import Button from "@/components/ui/Button";
import { startConnection, joinChannel } from "@/lib/signalr";
import { useAuthStore } from "@/store/authStore";

const ALL_COLUMNS: { status: OrderStatus; label: string; accent: string; dot: string }[] = [
  { status: "Received",       label: "Received",        accent: "text-blue-400",    dot: "bg-blue-400" },
  { status: "Preparing",      label: "Preparing",       accent: "text-amber-400",   dot: "bg-amber-400 animate-pulse" },
  { status: "OutForDelivery", label: "Out for Delivery", accent: "text-purple-400", dot: "bg-purple-400" },
  { status: "Delivered",      label: "Delivered",       accent: "text-emerald-400", dot: "bg-emerald-400" },
];

const KITCHEN_NEXT: Partial<Record<OrderStatus, OrderStatus>> = {
  Received: "Preparing",
  Preparing: "OutForDelivery",
};

const SERVER_NEXT: Partial<Record<OrderStatus, OrderStatus>> = {
  OutForDelivery: "Delivered",
};

export default function KitchenPage() {
  const { user } = useAuthStore();
  const isServer  = user?.role === "Server";
  const isKitchen = user?.role === "KitchenStaff";
  const isManager = user?.role === "Manager";

  const NEXT_STATUS = isServer ? SERVER_NEXT : isKitchen ? KITCHEN_NEXT : { ...KITCHEN_NEXT, ...SERVER_NEXT };
  const COLUMNS = isServer
    ? ALL_COLUMNS.filter((c) => ["OutForDelivery", "Delivered"].includes(c.status))
    : ALL_COLUMNS;

  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [advancing, setAdvancing] = useState<string | null>(null);

  const loadOrders = useCallback(() => {
    ordersApi.getActive()
      .then(setOrders)
      .catch(() => toast.error("Failed to load orders"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { loadOrders(); }, [loadOrders]);

  useEffect(() => {
    let conn: Awaited<ReturnType<typeof startConnection>> | null = null;
    const setup = async () => {
      try {
        conn = await startConnection();
        await joinChannel("kitchen");
        conn.on("OrderCreated", () => { toast("New order received"); loadOrders(); });
        conn.on("OrderUpdated", () => { loadOrders(); });
      } catch { /* SignalR unavailable */ }
    };
    setup();
    return () => {
      conn?.off("OrderCreated");
      conn?.off("OrderUpdated");
    };
  }, [loadOrders]);

  const advance = async (orderId: string, nextStatus: OrderStatus) => {
    setAdvancing(orderId);
    try {
      await ordersApi.updateStatus(orderId, nextStatus);
      loadOrders();
    } catch {
      toast.error("Failed to update order");
    } finally {
      setAdvancing(null);
    }
  };

  return (
    <div>
      {/* Header */}
      <div className="mb-8 pb-6 border-b border-navy-700 flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <span className="h-px w-6 bg-gold-500/50" />
            <span className="text-xs text-gold-500/70 tracking-widest uppercase">
              {isServer ? "Server" : isKitchen ? "Kitchen" : "Kitchen & Delivery"}
            </span>
          </div>
          <h1 className="font-serif text-4xl font-light text-white">Orders Board</h1>
        </div>
        <div className="flex items-center gap-2 text-xs text-emerald-400 mt-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          Live
        </div>
      </div>

      {/* Kanban columns */}
      {loading ? (
        <div className="text-center py-20 text-slate-600 font-light">Loading orders…</div>
      ) : (
        <div className={`grid gap-4 ${COLUMNS.length === 4 ? "grid-cols-4" : "grid-cols-2"}`}>
          {COLUMNS.map((col) => {
            const colOrders = orders.filter((o) => o.status === col.status);
            const nextStatus = NEXT_STATUS[col.status];
            return (
              <div key={col.status} className="flex flex-col gap-3">
                {/* Column header */}
                <div className="flex items-center gap-2.5 px-1 mb-1">
                  <span className={`w-2 h-2 rounded-full shrink-0 ${col.dot}`} />
                  <span className={`text-xs tracking-widest uppercase font-medium ${col.accent}`}>
                    {col.label}
                  </span>
                  <span className="ml-auto text-xs text-slate-700 font-serif">{colOrders.length}</span>
                </div>

                {/* Cards */}
                {colOrders.length === 0 ? (
                  <div className="bg-navy-800/40 border border-navy-700/50 border-dashed rounded-sm p-6 text-center text-slate-700 text-xs font-light">
                    Empty
                  </div>
                ) : (
                  colOrders.map((order) => (
                    <div
                      key={order.id}
                      className="bg-navy-800 border border-navy-700 rounded-sm p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="font-serif text-base text-white">Room {order.roomId?.slice(0, 6)}</p>
                          <p className="text-xs text-slate-600 font-light mt-0.5">
                            {format(new Date(order.createdAt), "HH:mm")}
                          </p>
                        </div>
                        <span className={`font-serif text-lg ${col.accent}`}>
                          ${order.totalPrice}
                        </span>
                      </div>

                      {order.items?.slice(0, 3).map((item, i) => (
                        <div key={i} className="flex justify-between text-xs">
                          <span className="text-slate-400 font-light">{item.menuItemName}</span>
                          <span className="text-slate-600">×{item.quantity}</span>
                        </div>
                      ))}
                      {(order.items?.length ?? 0) > 3 && (
                        <p className="text-xs text-slate-700 font-light">
                          +{(order.items?.length ?? 0) - 3} more
                        </p>
                      )}

                      {nextStatus && (
                        <button
                          disabled={advancing === order.id}
                          onClick={() => advance(order.id, nextStatus)}
                          className="w-full text-xs border border-gold-500/30 hover:border-gold-500/70 text-gold-500 hover:text-gold-400 py-2 rounded-sm transition-colors disabled:opacity-40 tracking-wide"
                        >
                          {advancing === order.id ? "…" : `→ ${nextStatus}`}
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
