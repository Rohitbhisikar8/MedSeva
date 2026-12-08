"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  BadgeCheck,
  Boxes,
  Building2,
  CheckCircle2,
  CircleDollarSign,
  ClipboardList,
  PackagePlus,
  RefreshCw,
  ShieldCheck,
  Store,
  Users,
  XCircle,
} from "lucide-react";
import { StatusBadge } from "@/components/order-status";
import { useToast } from "@/components/providers/toast-provider";
import { api } from "@/lib/api-client";
import { CATEGORIES, formatCurrency, statusLabel } from "@/lib/constants";
import type { Order, Store as StoreType } from "@/lib/types";

type Overview = {
  totalUsers: number;
  totalStores: number;
  verifiedStores: number;
  totalOrders: number;
  activeOrders: number;
  deliveredOrders: number;
  rejectedOrders: number;
  revenue: string;
  pendingStores: number;
  pendingRiders: number;
  statusCounts: Record<string, number>;
  recentOrders: Order[];
};

type VerificationData = {
  stores: {
    store: StoreType;
    owner: { fullName: string; email: string; phone: string };
  }[];
  riders: {
    id: string;
    fullName: string;
    email: string;
    phone: string;
    isVerified: boolean;
    isOnline: boolean;
    createdAt: string;
  }[];
};

export function AdminDashboard({ name }: { name: string }) {
  const [tab, setTab] = useState<
    "overview" | "orders" | "verifications" | "catalog"
  >("overview");
  const [overview, setOverview] = useState<Overview | null>(null);
  const [verifications, setVerifications] = useState<VerificationData | null>(
    null,
  );
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [rerouteStore, setRerouteStore] = useState<Record<string, string>>({});
  const [medicine, setMedicine] = useState({
    name: "",
    saltComposition: "",
    manufacturer: "",
    category: CATEGORIES[0] as string,
    description: "",
    dosageForm: "Tablet",
    packSize: "",
    mrp: "",
    prescriptionRequired: false,
  });
  const { notify } = useToast();

  const applyAdminData = useCallback(
    (
      overviewData: Overview,
      verificationData: VerificationData,
      orderData: Order[],
    ) => {
      setOverview(overviewData);
      setVerifications(verificationData);
      setOrders(orderData);
    },
    [],
  );

  const load = useCallback(async () => {
    try {
      const [overviewData, verificationData, orderData] = await Promise.all([
        api<Overview>("/api/admin/overview"),
        api<VerificationData>("/api/admin/verifications"),
        api<Order[]>("/api/orders"),
      ]);
      applyAdminData(overviewData, verificationData, orderData);
    } catch (caught) {
      notify(
        caught instanceof Error
          ? caught.message
          : "Unable to load admin console.",
        "error",
      );
    } finally {
      setLoading(false);
    }
  }, [applyAdminData, notify]);

  useEffect(() => {
    let active = true;

    async function pollAdminConsole() {
      try {
        const [overviewData, verificationData, orderData] = await Promise.all([
          api<Overview>("/api/admin/overview"),
          api<VerificationData>("/api/admin/verifications"),
          api<Order[]>("/api/orders"),
        ]);
        if (active) {
          applyAdminData(overviewData, verificationData, orderData);
        }
      } catch (caught) {
        if (active) {
          notify(
            caught instanceof Error
              ? caught.message
              : "Unable to load admin console.",
            "error",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void pollAdminConsole();
    const interval = window.setInterval(() => {
      void pollAdminConsole();
    }, 20000);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [applyAdminData, notify]);

  async function verification(
    kind: "STORE" | "RIDER",
    id: string,
    status: "VERIFIED" | "REJECTED",
  ) {
    try {
      await api("/api/admin/verifications", {
        method: "PATCH",
        body: JSON.stringify({ kind, id, status }),
      });
      notify(
        `${kind === "STORE" ? "Pharmacy" : "Rider"} ${status.toLowerCase()}.`,
      );
      await load();
    } catch (caught) {
      notify(
        caught instanceof Error
          ? caught.message
          : "Unable to update verification.",
        "error",
      );
    }
  }

  async function adminAdvance(order: Order, action: string) {
    try {
      await api(`/api/orders/${order.id}/advance`, {
        method: "PATCH",
        body: JSON.stringify({ action, reason: "Resolved by platform admin" }),
      });
      notify(`Order ${order.orderCode} updated.`);
      await load();
    } catch (caught) {
      notify(
        caught instanceof Error ? caught.message : "Unable to update order.",
        "error",
      );
    }
  }

  async function assignRider(order: Order) {
    try {
      await api(`/api/orders/${order.id}/assign`, {
        method: "PATCH",
        body: JSON.stringify({}),
      });
      notify("Online rider assigned.");
      await load();
    } catch (caught) {
      notify(
        caught instanceof Error ? caught.message : "Unable to assign rider.",
        "error",
      );
    }
  }

  async function reroute(order: Order) {
    const storeId = rerouteStore[order.id];
    if (!storeId) return notify("Select a fallback pharmacy first.", "error");
    try {
      await api("/api/admin/orders", {
        method: "PATCH",
        body: JSON.stringify({ orderId: order.id, storeId }),
      });
      notify(`Order ${order.orderCode} rerouted successfully.`);
      await load();
    } catch (caught) {
      notify(
        caught instanceof Error ? caught.message : "Unable to reroute order.",
        "error",
      );
    }
  }

  async function addMedicine(event: React.FormEvent) {
    event.preventDefault();
    try {
      await api("/api/admin/medicines", {
        method: "POST",
        body: JSON.stringify({ ...medicine, mrp: Number(medicine.mrp) }),
      });
      notify("Master product created. Pharmacies can now add it to inventory.");
      setMedicine({
        name: "",
        saltComposition: "",
        manufacturer: "",
        category: CATEGORIES[0],
        description: "",
        dosageForm: "Tablet",
        packSize: "",
        mrp: "",
        prescriptionRequired: false,
      });
    } catch (caught) {
      notify(
        caught instanceof Error ? caught.message : "Unable to create product.",
        "error",
      );
    }
  }

  if (loading || !overview)
    return <div className="h-96 animate-pulse rounded-3xl bg-slate-200" />;
  const verifiedStores =
    verifications?.stores.filter(
      (entry) => entry.store.status === "VERIFIED",
    ) ?? [];
  const pendingStores =
    verifications?.stores.filter((entry) => entry.store.status === "PENDING") ??
    [];
  const pendingRiders =
    verifications?.riders.filter((rider) => !rider.isVerified) ?? [];

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-slate-500">Platform control centre</p>
          <h1 className="mt-1 text-3xl font-extrabold">
            Good day, {name.split(" ")[0]}
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Monitor marketplace health, verify partners and resolve exceptions.
          </p>
        </div>
        <button onClick={() => void load()} className="btn-secondary">
          <RefreshCw className="h-4 w-4" />
          Refresh data
        </button>
      </div>
      <div className="mt-7 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <CircleDollarSign className="h-5 w-5 text-emerald-500" />
            <span className="badge bg-emerald-50 text-emerald-600">
              Delivered GMV
            </span>
          </div>
          <strong className="mt-4 block text-2xl">
            {formatCurrency(overview.revenue)}
          </strong>
          <span className="text-xs text-slate-500">Platform order value</span>
        </div>
        <div className="card p-5">
          <ClipboardList className="h-5 w-5 text-red-500" />
          <strong className="mt-4 block text-2xl">
            {overview.totalOrders}
          </strong>
          <span className="text-xs text-slate-500">
            Total orders · {overview.activeOrders} active
          </span>
        </div>
        <div className="card p-5">
          <Store className="h-5 w-5 text-violet-500" />
          <strong className="mt-4 block text-2xl">
            {overview.verifiedStores}/{overview.totalStores}
          </strong>
          <span className="text-xs text-slate-500">Verified pharmacies</span>
        </div>
        <div className="card p-5">
          <Users className="h-5 w-5 text-blue-500" />
          <strong className="mt-4 block text-2xl">{overview.totalUsers}</strong>
          <span className="text-xs text-slate-500">Registered users</span>
        </div>
      </div>

      <div className="mt-7 flex gap-1 overflow-x-auto rounded-2xl bg-slate-200/60 p-1 sm:w-fit">
        {(["overview", "orders", "verifications", "catalog"] as const).map(
          (item) => (
            <button
              key={item}
              onClick={() => setTab(item)}
              className={`shrink-0 rounded-xl px-4 py-2.5 text-sm font-semibold capitalize ${tab === item ? "bg-white text-slate-950 shadow-sm" : "text-slate-500"}`}
            >
              {item === "verifications"
                ? `Verifications (${pendingStores.length + pendingRiders.length})`
                : item}
            </button>
          ),
        )}
      </div>

      {tab === "overview" && (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1.3fr_0.7fr">
          <section className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h2 className="font-bold">Live order flow</h2>
              <button
                onClick={() => setTab("orders")}
                className="text-xs font-bold text-red-600"
              >
                View all orders
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {orders.slice(0, 7).map((order) => (
                <div
                  key={order.id}
                  className="flex items-center gap-3 px-5 py-4"
                >
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-red-50 text-red-600">
                    <ClipboardList className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <strong className="text-sm">{order.orderCode}</strong>
                      <StatusBadge status={order.status} />
                    </div>
                    <p className="mt-1 truncate text-xs text-slate-500">
                      {order.customer.fullName} → {order.store.name}
                    </p>
                  </div>
                  <div className="text-right">
                    <strong className="text-sm">
                      {formatCurrency(order.totalAmount)}
                    </strong>
                    <p className="mt-1 text-[10px] text-slate-400">
                      {new Date(order.placedAt).toLocaleDateString("en-IN")}
                    </p>
                  </div>
                </div>
              ))}
              {orders.length === 0 && (
                <p className="p-8 text-center text-sm text-slate-500">
                  Orders will appear here as customers check out.
                </p>
              )}
            </div>
          </section>
          <div className="space-y-4">
            <section className="card p-5">
              <h2 className="font-bold">Order status distribution</h2>
              <div className="mt-4 space-y-3">
                {Object.entries(overview.statusCounts).map(
                  ([status, count]) => (
                    <div key={status}>
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-500">
                          {statusLabel(status)}
                        </span>
                        <strong>{count}</strong>
                      </div>
                      <div className="mt-1.5 h-1.5 rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-red-500"
                          style={{
                            width: `${Math.max(6, (count / Math.max(1, overview.totalOrders)) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  ),
                )}
              </div>
            </section>
            <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
              <div className="flex items-center gap-2 text-amber-800">
                <AlertTriangle className="h-5 w-5" />
                <h2 className="font-bold">Needs attention</h2>
              </div>
              <p className="mt-3 text-sm text-amber-800">
                <strong>{pendingStores.length}</strong> pharmacy and{" "}
                <strong>{pendingRiders.length}</strong> rider verifications
                pending.
              </p>
              <p className="mt-1 text-sm text-amber-800">
                <strong>{overview.rejectedOrders}</strong> rejected/cancelled
                orders may need fallback routing.
              </p>
              <button
                onClick={() => setTab("verifications")}
                className="mt-4 text-xs font-bold text-amber-900 underline"
              >
                Open verification queue
              </button>
            </section>
          </div>
        </div>
      )}

      {tab === "orders" && (
        <section className="mt-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold">Platform-wide orders</h2>
              <p className="mt-1 text-xs text-slate-500">
                Accept on behalf of stores, resolve delivery exceptions, or
                reroute rejected orders.
              </p>
            </div>
          </div>
          <div className="mt-4 space-y-3">
            {orders.map((order) => (
              <article key={order.id} className="card p-4">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="min-w-52 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <strong className="text-sm">{order.orderCode}</strong>
                      <StatusBadge status={order.status} />
                      {order.items.some(
                        (item) => item.prescriptionRequired,
                      ) && (
                        <span className="badge bg-violet-50 text-violet-600">
                          Rx{" "}
                          {order.prescriptionVerified ? "verified" : "pending"}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {order.customer.fullName} · {order.store.name} ·{" "}
                      {order.items.length} items ·{" "}
                      {formatCurrency(order.totalAmount)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {order.status === "PLACED" && (
                      <>
                        {order.items.some(
                          (item) => item.prescriptionRequired,
                        ) &&
                          !order.prescriptionVerified && (
                            <button
                              onClick={() =>
                                void adminAdvance(order, "VERIFY_PRESCRIPTION")
                              }
                              className="btn-secondary px-3 py-2 text-xs"
                            >
                              Verify Rx
                            </button>
                          )}
                        <button
                          onClick={() => void adminAdvance(order, "ACCEPT")}
                          className="btn-green px-3 py-2 text-xs"
                        >
                          Accept
                        </button>
                      </>
                    )}
                    {order.status === "ACCEPTED" && (
                      <button
                        onClick={() => void adminAdvance(order, "PACK")}
                        className="btn-primary px-3 py-2 text-xs"
                      >
                        Mark packed
                      </button>
                    )}
                    {["ACCEPTED", "PACKED"].includes(order.status) &&
                      !order.riderId && (
                        <button
                          onClick={() => void assignRider(order)}
                          className="btn-secondary px-3 py-2 text-xs"
                        >
                          Assign rider
                        </button>
                      )}
                    {order.status === "PACKED" && order.riderId && (
                      <button
                        onClick={() => void adminAdvance(order, "PICKUP")}
                        className="btn-primary px-3 py-2 text-xs"
                      >
                        Mark picked up
                      </button>
                    )}
                    {order.status === "OUT_FOR_DELIVERY" && (
                      <button
                        onClick={() => void adminAdvance(order, "DELIVER")}
                        className="btn-green px-3 py-2 text-xs"
                      >
                        Mark delivered
                      </button>
                    )}
                    {["REJECTED", "CANCELLED", "PLACED"].includes(
                      order.status,
                    ) && (
                      <>
                        <select
                          value={rerouteStore[order.id] ?? ""}
                          onChange={(event) =>
                            setRerouteStore({
                              ...rerouteStore,
                              [order.id]: event.target.value,
                            })
                          }
                          className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs"
                        >
                          <option value="">Fallback pharmacy</option>
                          {verifiedStores
                            .filter((entry) => entry.store.id !== order.storeId)
                            .map((entry) => (
                              <option
                                key={entry.store.id}
                                value={entry.store.id}
                              >
                                {entry.store.name}
                              </option>
                            ))}
                        </select>
                        <button
                          onClick={() => void reroute(order)}
                          className="btn-secondary px-3 py-2 text-xs"
                        >
                          Reroute
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {tab === "verifications" && (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <section>
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <Building2 className="h-5 w-5 text-red-500" />
              Pharmacy verification queue
            </h2>
            <div className="mt-4 space-y-3">
              {pendingStores.map(({ store, owner }) => (
                <article key={store.id} className="card p-5">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-bold">{store.name}</h3>
                      <p className="mt-1 text-xs text-slate-500">
                        {store.addressLine}, {store.city} – {store.pincode}
                      </p>
                    </div>
                    <span className="badge bg-amber-50 text-amber-700">
                      Pending
                    </span>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-slate-400">License</span>
                      <strong className="mt-1 block">
                        {store.licenseNumber}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-400">Owner</span>
                      <strong className="mt-1 block">{owner.fullName}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400">Email</span>
                      <strong className="mt-1 block truncate">
                        {owner.email}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-400">Phone</span>
                      <strong className="mt-1 block">{owner.phone}</strong>
                    </div>
                  </div>
                  <div className="mt-4 flex gap-2">
                    <button
                      onClick={() =>
                        void verification("STORE", store.id, "VERIFIED")
                      }
                      className="btn-green flex-1 px-3 py-2 text-xs"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Verify & publish
                    </button>
                    <button
                      onClick={() =>
                        void verification("STORE", store.id, "REJECTED")
                      }
                      className="btn-secondary px-3 py-2 text-xs text-red-600"
                    >
                      <XCircle className="h-4 w-4" />
                      Reject
                    </button>
                  </div>
                </article>
              ))}
              {pendingStores.length === 0 && (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
                  No pharmacy applications waiting.
                </div>
              )}
            </div>
          </section>
          <section>
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <ShieldCheck className="h-5 w-5 text-emerald-500" />
              Rider verification queue
            </h2>
            <div className="mt-4 space-y-3">
              {pendingRiders.map((rider) => (
                <article key={rider.id} className="card p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-bold">{rider.fullName}</h3>
                      <p className="mt-1 text-xs text-slate-500">
                        {rider.email} · {rider.phone}
                      </p>
                    </div>
                    <span className="badge bg-amber-50 text-amber-700">
                      Pending
                    </span>
                  </div>
                  <div className="mt-4 flex gap-2">
                    <button
                      onClick={() =>
                        void verification("RIDER", rider.id, "VERIFIED")
                      }
                      className="btn-green flex-1 px-3 py-2 text-xs"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Approve rider
                    </button>
                    <button
                      onClick={() =>
                        void verification("RIDER", rider.id, "REJECTED")
                      }
                      className="btn-secondary px-3 py-2 text-xs text-red-600"
                    >
                      <XCircle className="h-4 w-4" />
                      Reject
                    </button>
                  </div>
                </article>
              ))}
              {pendingRiders.length === 0 && (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
                  No rider applications waiting.
                </div>
              )}
            </div>
            <h3 className="mt-7 text-sm font-bold">Verified partners</h3>
            <div className="mt-3 space-y-2">
              {verifiedStores.map(({ store }) => (
                <div
                  key={store.id}
                  className="flex items-center gap-2 rounded-xl bg-white p-3 text-xs"
                >
                  <BadgeCheck className="h-4 w-4 text-emerald-500" />
                  <span className="font-semibold">{store.name}</span>
                  <span className="ml-auto text-slate-400">
                    {store.pincode}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {tab === "catalog" && (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_0.75fr]">
          <form onSubmit={addMedicine} className="card p-6">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <PackagePlus className="h-5 w-5 text-red-500" />
              Add master medicine / product
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Creates a central product definition. Inventory remains
              independent for each pharmacy.
            </p>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label>
                <span className="label">Product / medicine name</span>
                <input
                  required
                  value={medicine.name}
                  onChange={(event) =>
                    setMedicine({ ...medicine, name: event.target.value })
                  }
                  className="input"
                  placeholder="e.g. Paracetamol 500 Tablet"
                />
              </label>
              <label>
                <span className="label">
                  Salt / composition / key ingredients
                </span>
                <input
                  required
                  value={medicine.saltComposition}
                  onChange={(event) =>
                    setMedicine({
                      ...medicine,
                      saltComposition: event.target.value,
                    })
                  }
                  className="input"
                />
              </label>
              <label>
                <span className="label">Manufacturer / brand</span>
                <input
                  required
                  value={medicine.manufacturer}
                  onChange={(event) =>
                    setMedicine({
                      ...medicine,
                      manufacturer: event.target.value,
                    })
                  }
                  className="input"
                />
              </label>
              <label>
                <span className="label">Category</span>
                <select
                  value={medicine.category}
                  onChange={(event) =>
                    setMedicine({ ...medicine, category: event.target.value })
                  }
                  className="input"
                >
                  {CATEGORIES.map((category) => (
                    <option key={category}>{category}</option>
                  ))}
                </select>
              </label>
              <label className="sm:col-span-2">
                <span className="label">Description</span>
                <input
                  required
                  minLength={5}
                  value={medicine.description}
                  onChange={(event) =>
                    setMedicine({
                      ...medicine,
                      description: event.target.value,
                    })
                  }
                  className="input"
                />
              </label>
              <label>
                <span className="label">Dosage form</span>
                <input
                  required
                  value={medicine.dosageForm}
                  onChange={(event) =>
                    setMedicine({ ...medicine, dosageForm: event.target.value })
                  }
                  className="input"
                />
              </label>
              <label>
                <span className="label">Pack size</span>
                <input
                  required
                  value={medicine.packSize}
                  onChange={(event) =>
                    setMedicine({ ...medicine, packSize: event.target.value })
                  }
                  className="input"
                  placeholder="e.g. 10 tablets"
                />
              </label>
              <label>
                <span className="label">Maximum retail price (₹)</span>
                <input
                  required
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={medicine.mrp}
                  onChange={(event) =>
                    setMedicine({ ...medicine, mrp: event.target.value })
                  }
                  className="input"
                />
              </label>
              <label className="flex items-center gap-2 self-end rounded-xl bg-slate-50 p-3 text-sm">
                <input
                  type="checkbox"
                  checked={medicine.prescriptionRequired}
                  onChange={(event) =>
                    setMedicine({
                      ...medicine,
                      prescriptionRequired: event.target.checked,
                    })
                  }
                  className="accent-red-600"
                />
                Prescription required
              </label>
            </div>
            <button className="btn-primary mt-6">
              <PackagePlus className="h-4 w-4" />
              Create master product
            </button>
          </form>
          <section className="space-y-4">
            <div className="card p-6">
              <Boxes className="h-7 w-7 text-violet-500" />
              <h3 className="mt-4 font-bold">Zero-inventory architecture</h3>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                Med Seva never owns product stock. Each pharmacy controls its
                own quantity and price. Orders deduct stock atomically and are
                fulfilled directly by the selected store.
              </p>
            </div>
            <div className="card p-6">
              <h3 className="font-bold">Marketplace rules</h3>
              <ul className="mt-3 space-y-3 text-sm text-slate-500">
                <li>
                  • Prescription medicines require pharmacist verification.
                </li>
                <li>• One order can contain items from only one pharmacy.</li>
                <li>• Delivery is free for orders of ₹499 or more.</li>
                <li>• Rejected orders release stock and can be rerouted.</li>
              </ul>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}