"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  BadgeCheck,
  Boxes,
  Building2,
  Clock3,
  IndianRupee,
  PackagePlus,
  Pencil,
  Save,
  ShoppingBag,
  Store,
  X,
} from "lucide-react";
import { OrderCard } from "@/components/order-card";
import { useToast } from "@/components/providers/toast-provider";
import { api } from "@/lib/api-client";
import { CATEGORIES, formatCurrency } from "@/lib/constants";
import type { InventoryRecord, Order, Store as StoreType } from "@/lib/types";

type MasterMedicine = {
  id: string;
  name: string;
  category: string;
  manufacturer: string;
  mrp: string;
  prescriptionRequired: boolean;
};

export function PharmacistDashboard({ name }: { name: string }) {
  const [tab, setTab] = useState<"orders" | "inventory" | "store">("orders");
  const [store, setStore] = useState<StoreType | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [inventory, setInventory] = useState<InventoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [orderFilter, setOrderFilter] = useState("ACTIVE");
  const [drafts, setDrafts] = useState<
    Record<string, { stockQty: string; price: string }>
  >({});
  const [addOpen, setAddOpen] = useState(false);
  const [masters, setMasters] = useState<MasterMedicine[]>([]);
  const [newItem, setNewItem] = useState({
    medicineId: "",
    stockQty: "20",
    price: "",
    prescriptionRequired: false,
  });
  const { notify } = useToast();

  const applyDashboardData = useCallback(
    (
      storeData: StoreType,
      orderData: Order[],
      inventoryData: InventoryRecord[],
    ) => {
      setStore(storeData);
      setOrders(orderData);
      setInventory(inventoryData);
      setDrafts(
        Object.fromEntries(
          inventoryData.map((row) => [
            row.inventory.id,
            {
              stockQty: String(row.inventory.stockQty),
              price: row.inventory.price,
            },
          ]),
        ),
      );
    },
    [],
  );

  const load = useCallback(async () => {
    try {
      const [storeData, orderData, inventoryData] = await Promise.all([
        api<StoreType>("/api/stores/me"),
        api<Order[]>("/api/orders"),
        api<InventoryRecord[]>("/api/stores/inventory"),
      ]);
      applyDashboardData(storeData, orderData, inventoryData);
    } catch (caught) {
      notify(
        caught instanceof Error
          ? caught.message
          : "Unable to load pharmacy dashboard.",
        "error",
      );
    } finally {
      setLoading(false);
    }
  }, [applyDashboardData, notify]);

  useEffect(() => {
    let active = true;

    async function pollDashboard() {
      try {
        const [storeData, orderData, inventoryData] = await Promise.all([
          api<StoreType>("/api/stores/me"),
          api<Order[]>("/api/orders"),
          api<InventoryRecord[]>("/api/stores/inventory"),
        ]);
        if (active) {
          applyDashboardData(storeData, orderData, inventoryData);
        }
      } catch (caught) {
        if (active) {
          notify(
            caught instanceof Error
              ? caught.message
              : "Unable to load pharmacy dashboard.",
            "error",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void pollDashboard();
    const interval = window.setInterval(() => {
      void pollDashboard();
    }, 15000);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [applyDashboardData, notify]);

  const filteredOrders = useMemo(
    () =>
      orders.filter((order) =>
        orderFilter === "ALL"
          ? true
          : orderFilter === "ACTIVE"
            ? !["DELIVERED", "REJECTED", "CANCELLED"].includes(order.status)
            : order.status === orderFilter,
      ),
    [orders, orderFilter],
  );
  const activeOrders = orders.filter(
    (order) => !["DELIVERED", "REJECTED", "CANCELLED"].includes(order.status),
  );
  const deliveredRevenue = orders
    .filter((order) => order.status === "DELIVERED")
    .reduce((sum, order) => sum + Number(order.totalAmount), 0);
  const lowStock = inventory.filter(
    (row) => row.inventory.stockQty <= 10,
  ).length;

  async function saveInventory(row: InventoryRecord) {
    const draft = drafts[row.inventory.id];
    try {
      await api("/api/stores/inventory", {
        method: "PATCH",
        body: JSON.stringify({
          inventoryId: row.inventory.id,
          stockQty: Number(draft.stockQty),
          price: Number(draft.price),
          prescriptionRequired: row.inventory.prescriptionRequired,
        }),
      });
      notify(`${row.medicine.name} inventory updated.`);
      await load();
    } catch (caught) {
      notify(
        caught instanceof Error
          ? caught.message
          : "Unable to update inventory.",
        "error",
      );
    }
  }

  async function openAddProduct() {
    setAddOpen(true);
    if (!masters.length) {
      try {
        setMasters(await api<MasterMedicine[]>("/api/admin/medicines"));
      } catch (caught) {
        notify(
          caught instanceof Error ? caught.message : "Unable to load catalog.",
          "error",
        );
      }
    }
  }

  async function addInventory(event: React.FormEvent) {
    event.preventDefault();
    try {
      await api("/api/stores/inventory", {
        method: "POST",
        body: JSON.stringify({
          medicineId: newItem.medicineId,
          stockQty: Number(newItem.stockQty),
          price: Number(newItem.price),
          prescriptionRequired: newItem.prescriptionRequired,
        }),
      });
      notify("Product added to your store inventory.");
      setAddOpen(false);
      setNewItem({
        medicineId: "",
        stockQty: "20",
        price: "",
        prescriptionRequired: false,
      });
      await load();
    } catch (caught) {
      notify(
        caught instanceof Error ? caught.message : "Unable to add product.",
        "error",
      );
    }
  }

  async function updateProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      await api("/api/stores/me", {
        method: "PATCH",
        body: JSON.stringify({
          name: form.get("name"),
          phone: form.get("phone"),
          addressLine: form.get("addressLine"),
          city: form.get("city"),
          state: form.get("state"),
          pincode: form.get("pincode"),
          openingTime: form.get("openingTime"),
          closingTime: form.get("closingTime"),
          etaMinutes: Number(form.get("etaMinutes")),
          deliveryFee: Number(form.get("deliveryFee")),
          isOpen: form.get("isOpen") === "on",
        }),
      });
      notify("Store profile and operating hours saved.");
      await load();
    } catch (caught) {
      notify(
        caught instanceof Error ? caught.message : "Unable to save store.",
        "error",
      );
    }
  }

  if (loading)
    return <div className="h-96 animate-pulse rounded-3xl bg-slate-200" />;
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-slate-500">Pharmacy partner console</p>
          <h1 className="mt-1 text-3xl font-extrabold">
            {store?.name ?? `Hello, ${name}`}
          </h1>
          <p className="mt-2 flex items-center gap-2 text-sm text-slate-500">
            <Store className="h-4 w-4" />
            {store?.addressLine}, {store?.city} · {store?.pincode}
          </p>
        </div>
        <div className="flex gap-2">
          <span
            className={`badge px-3 py-2 ${store?.status === "VERIFIED" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}
          >
            {store?.status === "VERIFIED" ? (
              <BadgeCheck className="h-4 w-4" />
            ) : (
              <Clock3 className="h-4 w-4" />
            )}
            {store?.status === "VERIFIED"
              ? "Verified pharmacy"
              : "Verification pending"}
          </span>
          <span
            className={`badge px-3 py-2 ${store?.isOpen ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}
          >
            {store?.isOpen ? "Accepting orders" : "Store closed"}
          </span>
        </div>
      </div>
      {store?.status !== "VERIFIED" && (
        <div className="mt-5 flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <AlertTriangle className="h-5 w-5 shrink-0" />
          <div>
            <strong>Your store is awaiting admin verification.</strong>
            <p className="mt-1">
              You can prepare your inventory now. Your products will become
              visible to customers once an admin verifies license{" "}
              {store?.licenseNumber}.
            </p>
          </div>
        </div>
      )}
      <div className="mt-7 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="card p-4">
          <ShoppingBag className="h-5 w-5 text-red-500" />
          <strong className="mt-3 block text-2xl">{activeOrders.length}</strong>
          <span className="text-xs text-slate-500">Active orders</span>
        </div>
        <div className="card p-4">
          <Clock3 className="h-5 w-5 text-amber-500" />
          <strong className="mt-3 block text-2xl">
            {orders.filter((order) => order.status === "PLACED").length}
          </strong>
          <span className="text-xs text-slate-500">Need acceptance</span>
        </div>
        <div className="card p-4">
          <IndianRupee className="h-5 w-5 text-emerald-500" />
          <strong className="mt-3 block text-2xl">
            {formatCurrency(deliveredRevenue)}
          </strong>
          <span className="text-xs text-slate-500">Delivered sales</span>
        </div>
        <div className="card p-4">
          <Boxes className="h-5 w-5 text-violet-500" />
          <strong className="mt-3 block text-2xl">{lowStock}</strong>
          <span className="text-xs text-slate-500">Low-stock products</span>
        </div>
      </div>

      <div className="mt-7 flex gap-1 rounded-2xl bg-slate-200/60 p-1 sm:w-fit">
        {(["orders", "inventory", "store"] as const).map((item) => (
          <button
            key={item}
            onClick={() => setTab(item)}
            className={`flex-1 rounded-xl px-5 py-2.5 text-sm font-semibold capitalize sm:flex-none ${tab === item ? "bg-white text-slate-950 shadow-sm" : "text-slate-500"}`}
          >
            {item === "orders"
              ? `Orders (${orders.length})`
              : item === "inventory"
                ? `Inventory (${inventory.length})`
                : "Store profile"}
          </button>
        ))}
      </div>

      {tab === "orders" && (
        <section className="mt-6">
          <div className="flex gap-2 overflow-x-auto pb-2">
            {[
              "ACTIVE",
              "PLACED",
              "ACCEPTED",
              "PACKED",
              "OUT_FOR_DELIVERY",
              "DELIVERED",
              "ALL",
            ].map((filter) => (
              <button
                key={filter}
                onClick={() => setOrderFilter(filter)}
                className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ${orderFilter === filter ? "bg-slate-950 text-white" : "bg-white text-slate-500"}`}
              >
                {filter === "ALL"
                  ? "All orders"
                  : filter === "ACTIVE"
                    ? "Active"
                    : filter.replaceAll("_", " ").toLowerCase()}
              </button>
            ))}
          </div>
          <div className="mt-3 space-y-5">
            {filteredOrders.length ? (
              filteredOrders.map((order) => (
                <OrderCard
                  key={order.id}
                  order={order}
                  role="ROLE_PHARMACIST"
                  onRefresh={() => void load()}
                />
              ))
            ) : (
              <div className="rounded-3xl border border-dashed border-slate-300 bg-white py-14 text-center">
                <ShoppingBag className="mx-auto h-10 w-10 text-slate-300" />
                <h3 className="mt-3 font-bold">No orders here</h3>
                <p className="mt-1 text-sm text-slate-500">
                  New customer orders routed to your store will appear here.
                </p>
              </div>
            )}
          </div>
        </section>
      )}

      {tab === "inventory" && (
        <section className="mt-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold">Store-specific inventory</h2>
              <p className="mt-1 text-xs text-slate-500">
                Prices and stock here are what customers see for your pharmacy.
              </p>
            </div>
            <button
              onClick={() => void openAddProduct()}
              className="btn-primary"
            >
              <PackagePlus className="h-4 w-4" />
              Add product
            </button>
          </div>
          <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
            <table className="w-full min-w-[800px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Stock qty</th>
                  <th className="px-4 py-3">Selling price</th>
                  <th className="px-4 py-3">Rx</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {inventory.map((row) => {
                  const draft = drafts[row.inventory.id];
                  return (
                    <tr key={row.inventory.id} className="hover:bg-slate-50/50">
                      <td className="px-4 py-3">
                        <strong className="block max-w-64 truncate">
                          {row.medicine.name}
                        </strong>
                        <span className="text-xs text-slate-400">
                          {row.medicine.packSize}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        {row.medicine.category
                          .replace(" & Wellness", "")
                          .replace(" & Pharmacy", "")}
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          min="0"
                          value={draft?.stockQty ?? row.inventory.stockQty}
                          onChange={(event) =>
                            setDrafts((current) => ({
                              ...current,
                              [row.inventory.id]: {
                                ...current[row.inventory.id],
                                stockQty: event.target.value,
                              },
                            }))
                          }
                          className={`h-9 w-24 rounded-lg border px-2 ${row.inventory.stockQty <= 10 ? "border-red-200 bg-red-50 text-red-700" : "border-slate-200"}`}
                        />
                      </td>
                      <td className="px-4 py-3">
                        <div className="relative">
                          <span className="absolute left-2 top-2 text-slate-400">
                            ₹
                          </span>
                          <input
                            type="number"
                            min="0.01"
                            step="0.01"
                            value={draft?.price ?? row.inventory.price}
                            onChange={(event) =>
                              setDrafts((current) => ({
                                ...current,
                                [row.inventory.id]: {
                                  ...current[row.inventory.id],
                                  price: event.target.value,
                                },
                              }))
                            }
                            className="h-9 w-28 rounded-lg border border-slate-200 pl-6 pr-2"
                          />
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`badge ${row.inventory.prescriptionRequired ? "bg-red-50 text-red-600" : "bg-slate-100 text-slate-500"}`}
                        >
                          {row.inventory.prescriptionRequired
                            ? "Required"
                            : "No"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => void saveInventory(row)}
                          className="btn-secondary px-3 py-2 text-xs"
                        >
                          <Save className="h-3.5 w-3.5" />
                          Save
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === "store" && store && (
        <section className="mt-6 grid gap-6 lg:grid-cols-[1.3fr_0.7fr">
          <form onSubmit={updateProfile} className="card p-6">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <Building2 className="h-5 w-5 text-red-500" />
              Store profile & operating hours
            </h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label>
                <span className="label">Pharmacy name</span>
                <input
                  name="name"
                  defaultValue={store.name}
                  className="input"
                  required
                />
              </label>
              <label>
                <span className="label">Contact number</span>
                <input
                  name="phone"
                  defaultValue={store.phone}
                  className="input"
                  required
                />
              </label>
              <label className="sm:col-span-2">
                <span className="label">Shop address</span>
                <input
                  name="addressLine"
                  defaultValue={store.addressLine}
                  className="input"
                  required
                />
              </label>
              <label>
                <span className="label">City</span>
                <input
                  name="city"
                  defaultValue={store.city}
                  className="input"
                  required
                />
              </label>
              <label>
                <span className="label">State</span>
                <input
                  name="state"
                  defaultValue={store.state}
                  className="input"
                  required
                />
              </label>
              <label>
                <span className="label">Pincode</span>
                <input
                  name="pincode"
                  defaultValue={store.pincode}
                  className="input"
                  required
                />
              </label>
              <label>
                <span className="label">Average delivery ETA (minutes)</span>
                <input
                  name="etaMinutes"
                  type="number"
                  defaultValue={store.etaMinutes}
                  className="input"
                  required
                />
              </label>
              <label>
                <span className="label">Opening time</span>
                <input
                  name="openingTime"
                  type="time"
                  defaultValue={store.openingTime}
                  className="input"
                  required
                />
              </label>
              <label>
                <span className="label">Closing time</span>
                <input
                  name="closingTime"
                  type="time"
                  defaultValue={store.closingTime}
                  className="input"
                  required
                />
              </label>
              <label>
                <span className="label">Delivery fee (₹)</span>
                <input
                  name="deliveryFee"
                  type="number"
                  step="0.01"
                  defaultValue={store.deliveryFee}
                  className="input"
                  required
                />
              </label>
              <label className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
                <input
                  name="isOpen"
                  type="checkbox"
                  defaultChecked={store.isOpen}
                  className="h-4 w-4 accent-emerald-600"
                />
                <span className="text-sm font-medium">
                  Accept customer orders
                </span>
              </label>
            </div>
            <button className="btn-primary mt-6">
              <Save className="h-4 w-4" />
              Save store settings
            </button>
          </form>
          <div className="space-y-4">
            <div className="card p-6">
              <h3 className="font-bold">License & verification</h3>
              <div className="mt-4 space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500">Drug license</span>
                  <strong>{store.licenseNumber}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Status</span>
                  <span
                    className={
                      store.status === "VERIFIED"
                        ? "font-bold text-emerald-600"
                        : "font-bold text-amber-600"
                    }
                  >
                    {store.status}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Store rating</span>
                  <strong>
                    {store.rating} ({store.ratingCount} ratings)
                  </strong>
                </div>
              </div>
              <p className="mt-4 rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-500">
                Med Seva verifies pharmacy licenses before products become
                discoverable. Contact support to update a verified license.
              </p>
            </div>
            <div className="card p-6">
              <h3 className="font-bold">How order routing works</h3>
              <p className="mt-3 text-sm leading-6 text-slate-500">
                Customers choose your store based on location and live stock.
                Accepting quickly improves your visibility. If you reject an
                order, stock is released and an admin can reroute it to another
                local pharmacy.
              </p>
            </div>
          </div>
        </section>
      )}

      {addOpen && (
        <div className="fixed inset-0 z-[80] grid place-items-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold">Add store inventory</h2>
              <button
                onClick={() => setAddOpen(false)}
                className="rounded-full p-2 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={addInventory} className="mt-5 space-y-4">
              <label>
                <span className="label">Master catalog product</span>
                <select
                  required
                  value={newItem.medicineId}
                  onChange={(event) => {
                    const medicine = masters.find(
                      (item) => item.id === event.target.value,
                    );
                    setNewItem((current) => ({
                      ...current,
                      medicineId: event.target.value,
                      price: medicine
                        ? (Number(medicine.mrp) * 0.85).toFixed(2)
                        : "",
                      prescriptionRequired:
                        medicine?.prescriptionRequired ?? false,
                    }));
                  }}
                  className="input"
                >
                  <option value="">Select a product</option>
                  {masters.map((medicine) => (
                    <option key={medicine.id} value={medicine.id}>
                      {medicine.name} · {medicine.manufacturer}
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label>
                  <span className="label">Stock quantity</span>
                  <input
                    type="number"
                    required
                    min="0"
                    value={newItem.stockQty}
                    onChange={(event) =>
                      setNewItem({ ...newItem, stockQty: event.target.value })
                    }
                    className="input"
                  />
                </label>
                <label>
                  <span className="label">Selling price (₹)</span>
                  <input
                    type="number"
                    required
                    min="0.01"
                    step="0.01"
                    value={newItem.price}
                    onChange={(event) =>
                      setNewItem({ ...newItem, price: event.target.value })
                    }
                    className="input"
                  />
                </label>
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={newItem.prescriptionRequired}
                  onChange={(event) =>
                    setNewItem({
                      ...newItem,
                      prescriptionRequired: event.target.checked,
                    })
                  }
                  className="accent-red-600"
                />
                Prescription required
              </label>
              <p className="text-xs text-slate-500">
                Don&apos;t see the product? Ask an admin to add it to the master
                catalog.
              </p>
              <button className="btn-primary w-full justify-center">
                <PackagePlus className="h-4 w-4" />
                Add to my inventory
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}