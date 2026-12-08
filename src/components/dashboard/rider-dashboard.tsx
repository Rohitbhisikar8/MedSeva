"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Bike,
  Clock3,
  IndianRupee,
  MapPin,
  Power,
  ShieldCheck,
} from "lucide-react";
import { OrderCard } from "@/components/order-card";
import { useToast } from "@/components/providers/toast-provider";
import { api } from "@/lib/api-client";
import { formatCurrency } from "@/lib/constants";
import type { Order } from "@/lib/types";

export function RiderDashboard({
  name,
  verified,
  initialOnline,
}: {
  name: string;
  verified: boolean;
  initialOnline: boolean;
}) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [online, setOnline] = useState(initialOnline);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const { notify } = useToast();

  const load = useCallback(async () => {
    try {
      setOrders(await api<Order[]>("/api/orders"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const interval = window.setInterval(() => void load(), 12000);
    return () => window.clearInterval(interval);
  }, [load]);

  async function toggleDuty() {
    setBusy(true);
    try {
      const result = await api<{ isOnline: boolean }>(
        "/api/rider/availability",
        { method: "PATCH", body: JSON.stringify({ isOnline: !online }) },
      );
      setOnline(result.isOnline);
      notify(
        result.isOnline
          ? "You are online and ready for deliveries."
          : "You are now offline.",
      );
    } catch (caught) {
      notify(
        caught instanceof Error
          ? caught.message
          : "Unable to update duty status.",
        "error",
      );
    } finally {
      setBusy(false);
    }
  }

  const active = orders.filter(
    (order) => !["DELIVERED", "REJECTED", "CANCELLED"].includes(order.status),
  );
  const delivered = orders.filter((order) => order.status === "DELIVERED");
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-slate-500">Rider console</p>
          <h1 className="mt-1 text-3xl font-extrabold">
            Hello, {name.split(" ")[0]}
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Your pickups and deliveries, all in one place.
          </p>
        </div>
        <button
          onClick={() => void toggleDuty()}
          disabled={!verified || busy}
          className={`flex items-center gap-3 rounded-2xl px-5 py-3 font-bold text-white ${online ? "bg-emerald-600" : "bg-slate-700"}`}
        >
          <Power className="h-5 w-5" />
          {online ? "Online · On duty" : "Offline · Go online"}
        </button>
      </div>
      {!verified && (
        <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <strong>Verification pending.</strong> An admin must approve your
          rider profile before you can go online and receive deliveries.
        </div>
      )}
      <div className="mt-7 grid grid-cols-3 gap-3">
        <div className="card p-4">
          <Clock3 className="h-5 w-5 text-orange-500" />
          <strong className="mt-3 block text-2xl">{active.length}</strong>
          <span className="text-xs text-slate-500">Active deliveries</span>
        </div>
        <div className="card p-4">
          <ShieldCheck className="h-5 w-5 text-emerald-500" />
          <strong className="mt-3 block text-2xl">{delivered.length}</strong>
          <span className="text-xs text-slate-500">Completed</span>
        </div>
        <div className="card p-4">
          <IndianRupee className="h-5 w-5 text-violet-500" />
          <strong className="mt-3 block text-2xl">
            {formatCurrency(
              delivered.reduce(
                (sum, order) => sum + Number(order.deliveryFee) + 20,
                0,
              ),
            )}
          </strong>
          <span className="text-xs text-slate-500">Estimated earnings</span>
        </div>
      </div>
      <div
        className={`mt-6 flex items-center gap-3 rounded-2xl border p-4 text-sm ${online ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-slate-200 bg-white text-slate-500"}`}
      >
        <span
          className={`h-2.5 w-2.5 rounded-full ${online ? "animate-pulse bg-emerald-500" : "bg-slate-300"}`}
        />
        {online
          ? "You’re visible for new delivery assignments. Keep this app open for updates."
          : "Go online to receive new delivery assignments from pharmacies."}
      </div>
      <section className="mt-8">
        <h2 className="text-lg font-bold">Assigned deliveries</h2>
        {loading ? (
          <div className="mt-4 h-48 animate-pulse rounded-2xl bg-slate-200" />
        ) : active.length === 0 ? (
          <div className="mt-4 rounded-3xl border border-dashed border-slate-300 bg-white py-14 text-center">
            <Bike className="mx-auto h-12 w-12 text-slate-300" />
            <h3 className="mt-4 font-bold">No active deliveries</h3>
            <p className="mt-1 text-sm text-slate-500">
              {online
                ? "New assignments will appear here automatically."
                : "Go online to start receiving assignments."}
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-5">
            {active.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                role="ROLE_RIDER"
                onRefresh={() => void load()}
              />
            ))}
          </div>
        )}
      </section>
      {delivered.length > 0 && (
        <section className="mt-9">
          <h2 className="text-lg font-bold">Completed deliveries</h2>
          <div className="mt-4 space-y-4">
            {delivered.slice(0, 5).map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                role="ROLE_RIDER"
                onRefresh={() => void load()}
              />
            ))}
          </div>
        </section>
      )}
      <p className="mt-6 flex items-center gap-1 text-xs text-slate-400">
        <MapPin className="h-3 w-3" />
        Delivery assignments refresh every 12 seconds.
      </p>
    </div>
  );
}
