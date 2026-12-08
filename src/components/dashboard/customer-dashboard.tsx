"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ArrowRight, Clock3, PackageCheck, ShoppingBag } from "lucide-react";
import { OrderCard } from "@/components/order-card";
import { api } from "@/lib/api-client";
import { formatCurrency } from "@/lib/constants";
import type { Order } from "@/lib/types";

export function CustomerDashboard({ name }: { name: string }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const searchParams = useSearchParams();
  const highlighted = searchParams.get("order");

  const load = useCallback(async () => {
    try {
      setOrders(await api<Order[]>("/api/orders"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const interval = window.setInterval(() => void load(), 15000);
    return () => window.clearInterval(interval);
  }, [load]);

  useEffect(() => {
    if (highlighted && orders.length) {
      window.setTimeout(
        () =>
          document
            .getElementById(`order-${highlighted}`)
            ?.scrollIntoView({ behavior: "smooth", block: "center" }),
        300,
      );
    }
  }, [highlighted, orders.length]);

  const active = orders.filter(
    (order) => !["DELIVERED", "REJECTED", "CANCELLED"].includes(order.status),
  );
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-slate-500">
            Namaste, {name.split(" ")[0]} 👋
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight">
            Your health orders
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Track active deliveries and revisit past orders.
          </p>
        </div>
        <Link href="/" className="btn-primary">
          Order again
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
      <div className="mt-7 grid grid-cols-3 gap-3">
        <div className="card p-4">
          <ShoppingBag className="h-5 w-5 text-red-500" />
          <strong className="mt-3 block text-2xl">{orders.length}</strong>
          <span className="text-xs text-slate-500">Total orders</span>
        </div>
        <div className="card p-4">
          <Clock3 className="h-5 w-5 text-amber-500" />
          <strong className="mt-3 block text-2xl">{active.length}</strong>
          <span className="text-xs text-slate-500">Active now</span>
        </div>
        <div className="card p-4">
          <PackageCheck className="h-5 w-5 text-emerald-500" />
          <strong className="mt-3 block text-2xl">
            {orders.filter((order) => order.status === "DELIVERED").length}
          </strong>
          <span className="text-xs text-slate-500">Delivered</span>
        </div>
      </div>
      {active.length > 0 && (
        <section className="mt-8">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
            <h2 className="text-lg font-bold">Live tracking</h2>
            <span className="text-xs text-slate-400">
              Updates every 15 seconds
            </span>
          </div>
          <div className="mt-4 space-y-5">
            {active.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                role="ROLE_CUSTOMER"
                onRefresh={() => void load()}
                highlighted={highlighted === order.orderCode}
              />
            ))}
          </div>
        </section>
      )}
      <section className="mt-9">
        <h2 className="text-lg font-bold">Order history</h2>
        {loading ? (
          <div className="mt-4 h-48 animate-pulse rounded-2xl bg-slate-200" />
        ) : orders.length === 0 ? (
          <div className="mt-4 rounded-3xl border border-dashed border-slate-300 bg-white py-16 text-center">
            <ShoppingBag className="mx-auto h-12 w-12 text-slate-300" />
            <h3 className="mt-4 font-bold">No orders yet</h3>
            <p className="mt-1 text-sm text-slate-500">
              Your neighbourhood pharmacy is just a few taps away.
            </p>
            <Link href="/" className="btn-primary mt-5">
              Start shopping
            </Link>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {orders
              .filter((order) => !active.includes(order))
              .map((order) => (
                <OrderCard
                  key={order.id}
                  order={order}
                  role="ROLE_CUSTOMER"
                  onRefresh={() => void load()}
                  highlighted={highlighted === order.orderCode}
                />
              ))}
          </div>
        )}
      </section>
      {orders.length > 0 && (
        <p className="mt-6 text-xs text-slate-400">
          Total spend across all orders:{" "}
          {formatCurrency(
            orders.reduce((sum, order) => sum + Number(order.totalAmount), 0),
          )}
        </p>
      )}
    </div>
  );
}
