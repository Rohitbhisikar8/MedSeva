"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  FileCheck2,
  FileText,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { useCart } from "@/components/providers/cart-provider";
import { useToast } from "@/components/providers/toast-provider";
import { CategoryVisual, categoryTone } from "@/components/product-card";
import { api } from "@/lib/api-client";
import { formatCurrency } from "@/lib/constants";
import type { Order } from "@/lib/types";

export function CartDrawer() {
  const {
    cart,
    itemCount,
    subtotal,
    deliveryFee,
    total,
    drawerOpen,
    setDrawerOpen,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();
  const { user, openAuth } = useAuth();
  const { notify } = useToast();
  const [prescriptionUrl, setPrescriptionUrl] = useState("");
  const [prescriptionName, setPrescriptionName] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("COD");
  const [busy, setBusy] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);
  const rxRequired = cart.items.some((item) => item.prescriptionRequired);
  const amountForFreeDelivery = Math.max(0, 499 - subtotal);

  useEffect(() => {
    document.body.style.overflow = drawerOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [drawerOpen]);

  async function handleFile(file?: File) {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      notify("Prescription file must be smaller than 2 MB.", "error");
      return;
    }
    if (!["image/jpeg", "image/png", "application/pdf"].includes(file.type)) {
      notify("Upload a JPG, PNG or PDF prescription.", "error");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setPrescriptionUrl(String(reader.result));
      setPrescriptionName(file.name);
      notify("Prescription attached securely.");
    };
    reader.readAsDataURL(file);
  }

  async function checkout(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) {
      openAuth();
      notify("Sign in to place your order.", "error");
      return;
    }
    if (user.role !== "ROLE_CUSTOMER") {
      notify("Please use a customer account to place orders.", "error");
      return;
    }
    if (!cart.storeId || cart.items.length === 0) return;
    if (rxRequired && !prescriptionUrl) {
      notify(
        "Attach a prescription for the Rx medicines in your cart.",
        "error",
      );
      return;
    }
    const form = new FormData(event.currentTarget);
    setBusy(true);
    try {
      const order = await api<Order>("/api/orders", {
        method: "POST",
        body: JSON.stringify({
          storeId: cart.storeId,
          items: cart.items.map((item) => ({
            inventoryId: item.inventoryId,
            quantity: item.quantity,
          })),
          delivery: {
            name: form.get("name"),
            phone: form.get("phone"),
            addressLine: form.get("addressLine"),
            city: form.get("city"),
            state: form.get("state"),
            pincode: form.get("pincode"),
          },
          prescriptionUrl: prescriptionUrl || null,
          customerNote: form.get("note") || null,
          paymentMethod,
        }),
      });
      clearCart();
      setPrescriptionUrl("");
      setPrescriptionName("");
      setDrawerOpen(false);
      setPlacedOrder(order);
      notify(`Order ${order.orderCode} placed successfully!`);
    } catch (caught) {
      notify(
        caught instanceof Error ? caught.message : "Unable to place order.",
        "error",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {drawerOpen && (
        <div
          className="fixed inset-0 z-[70] bg-slate-950/50 backdrop-blur-sm"
          onClick={() => setDrawerOpen(false)}
        >
          <aside
            className="animate-slide-in ml-auto flex h-full w-full max-w-lg flex-col bg-slate-50 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
              <div>
                <div className="flex items-center gap-2">
                  <ShoppingBag className="h-5 w-5 text-red-600" />
                  <h2 className="text-lg font-bold">Your cart</h2>
                  <span className="badge bg-red-50 text-red-700">
                    {itemCount} items
                  </span>
                </div>
                {cart.storeName && (
                  <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                    <MapPin className="h-3 w-3" />
                    Fulfilled by {cart.storeName}
                  </p>
                )}
              </div>
              <button
                onClick={() => setDrawerOpen(false)}
                className="rounded-full p-2 hover:bg-slate-100"
                aria-label="Close cart"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {cart.items.length === 0 ? (
              <div className="grid flex-1 place-items-center p-8 text-center">
                <div>
                  <span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-red-50">
                    <ShoppingBag className="h-9 w-9 text-red-300" />
                  </span>
                  <h3 className="mt-5 text-xl font-bold">Your cart is empty</h3>
                  <p className="mt-2 text-sm text-slate-500">
                    Add medicines or wellness essentials from a nearby pharmacy.
                  </p>
                  <button
                    onClick={() => setDrawerOpen(false)}
                    className="btn-primary mt-6"
                  >
                    Browse products
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={checkout}
                className="flex min-h-0 flex-1 flex-col"
              >
                <div className="flex-1 space-y-4 overflow-y-auto p-4">
                  <div className="rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3">
                    {amountForFreeDelivery > 0 ? (
                      <p className="text-xs text-emerald-800">
                        Add{" "}
                        <strong>{formatCurrency(amountForFreeDelivery)}</strong>{" "}
                        more for free delivery.
                      </p>
                    ) : (
                      <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="h-4 w-4" />
                        You unlocked free delivery!
                      </p>
                    )}
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-emerald-100">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all"
                        style={{
                          width: `${Math.min(100, (subtotal / 499) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    {cart.items.map((item) => (
                      <div
                        key={item.inventoryId}
                        className="flex gap-3 rounded-2xl border border-slate-200 bg-white p-3"
                      >
                        <div
                          className={`grid h-14 w-14 shrink-0 place-items-center rounded-xl ${categoryTone(item.category)}`}
                        >
                          <CategoryVisual
                            category={item.category}
                            className="h-7 w-7"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h4 className="line-clamp-1 text-sm font-bold text-slate-800">
                                {item.name}
                              </h4>
                              <p className="mt-0.5 text-[11px] text-slate-500">
                                {item.packSize}
                                {item.prescriptionRequired
                                  ? " · Rx required"
                                  : ""}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeItem(item.inventoryId)}
                              className="text-slate-400 hover:text-red-600"
                              aria-label="Remove"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                          <div className="mt-2 flex items-center justify-between">
                            <span className="text-sm font-bold">
                              {formatCurrency(item.price * item.quantity)}
                            </span>
                            <div className="flex items-center gap-2 rounded-lg border border-slate-200 p-0.5">
                              <button
                                type="button"
                                onClick={() =>
                                  updateQuantity(
                                    item.inventoryId,
                                    item.quantity - 1,
                                  )
                                }
                                className="grid h-7 w-7 place-items-center rounded-md hover:bg-slate-100"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="w-5 text-center text-sm font-semibold">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                disabled={item.quantity >= item.stockQty}
                                onClick={() =>
                                  updateQuantity(
                                    item.inventoryId,
                                    item.quantity + 1,
                                  )
                                }
                                className="grid h-7 w-7 place-items-center rounded-md hover:bg-slate-100"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <section className="rounded-2xl border border-slate-200 bg-white p-4">
                    <div className="flex items-center justify-between">
                      <h3 className="flex items-center gap-2 text-sm font-bold">
                        <FileText className="h-4 w-4 text-red-600" />
                        Prescription{" "}
                        {rxRequired && (
                          <span className="badge bg-red-50 text-red-600">
                            Required
                          </span>
                        )}
                      </h3>
                      {prescriptionUrl && (
                        <span className="flex items-center gap-1 text-xs font-semibold text-emerald-600">
                          <FileCheck2 className="h-4 w-4" />
                          Attached
                        </span>
                      )}
                    </div>
                    {rxRequired && !prescriptionUrl && (
                      <p className="mt-2 text-xs leading-5 text-amber-700">
                        Your cart contains prescription medicines. A pharmacist
                        will verify this before accepting the order.
                      </p>
                    )}
                    <label className="mt-3 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-sm font-medium text-slate-600 transition hover:border-red-300 hover:bg-red-50">
                      <Upload className="h-4 w-4" />
                      {prescriptionName || "Upload JPG, PNG or PDF (max 2 MB)"}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,application/pdf"
                        className="hidden"
                        onChange={(event) =>
                          void handleFile(event.target.files?.[0])
                        }
                      />
                    </label>
                    <input
                      aria-label="Prescription reference link"
                      value={
                        prescriptionUrl.startsWith("data:")
                          ? ""
                          : prescriptionUrl
                      }
                      onChange={(event) => {
                        setPrescriptionUrl(event.target.value);
                        setPrescriptionName("");
                      }}
                      placeholder="Or paste a prescription reference link"
                      className="mt-2 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-red-300"
                    />
                  </section>

                  <section
                    className="rounded-2xl border border-slate-200 bg-white p-4"
                    key={user?.id ?? "guest"}
                  >
                    <h3 className="flex items-center gap-2 text-sm font-bold">
                      <MapPin className="h-4 w-4 text-red-600" />
                      Delivery address
                    </h3>
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <input
                        name="name"
                        required
                        defaultValue={user?.fullName ?? ""}
                        placeholder="Full name"
                        className="input"
                      />
                      <input
                        name="phone"
                        required
                        pattern="[6-9][0-9]{9}"
                        defaultValue={user?.phone ?? ""}
                        placeholder="Mobile number"
                        className="input"
                      />
                      <input
                        name="addressLine"
                        required
                        minLength={8}
                        placeholder="House, street and area"
                        className="input col-span-2"
                      />
                      <input
                        name="city"
                        required
                        defaultValue="Bengaluru"
                        placeholder="City"
                        className="input"
                      />
                      <input
                        name="state"
                        required
                        defaultValue="Karnataka"
                        placeholder="State"
                        className="input"
                      />
                      <input
                        name="pincode"
                        required
                        pattern="[0-9]{6}"
                        defaultValue={cart.items[0] ? "560102" : ""}
                        placeholder="Pincode"
                        className="input"
                      />
                      <input
                        name="note"
                        placeholder="Delivery note (optional)"
                        className="input"
                      />
                    </div>
                  </section>

                  <section className="rounded-2xl border border-slate-200 bg-white p-4">
                    <h3 className="text-sm font-bold">Payment method</h3>
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <label
                        className={`cursor-pointer rounded-xl border p-3 text-xs font-semibold ${paymentMethod === "COD" ? "border-red-500 bg-red-50 text-red-700" : "border-slate-200 text-slate-600"}`}
                      >
                        <input
                          type="radio"
                          name="payment"
                          className="mr-2"
                          checked={paymentMethod === "COD"}
                          onChange={() => setPaymentMethod("COD")}
                        />
                        Cash on delivery
                      </label>
                      <label
                        className={`cursor-pointer rounded-xl border p-3 text-xs font-semibold ${paymentMethod === "UPI_ON_DELIVERY" ? "border-red-500 bg-red-50 text-red-700" : "border-slate-200 text-slate-600"}`}
                      >
                        <input
                          type="radio"
                          name="payment"
                          className="mr-2"
                          checked={paymentMethod === "UPI_ON_DELIVERY"}
                          onChange={() => setPaymentMethod("UPI_ON_DELIVERY")}
                        />
                        UPI on delivery
                      </label>
                    </div>
                  </section>
                </div>

                <div className="border-t border-slate-200 bg-white p-4 shadow-[0_-8px_30px_rgba(15,23,42,0.04)]">
                  <div className="space-y-1.5 text-sm">
                    <div className="flex justify-between text-slate-500">
                      <span>Item total</span>
                      <span>{formatCurrency(subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-slate-500">
                      <span>Delivery fee</span>
                      <span
                        className={
                          deliveryFee === 0
                            ? "font-semibold text-emerald-600"
                            : ""
                        }
                      >
                        {deliveryFee === 0
                          ? "FREE"
                          : formatCurrency(deliveryFee)}
                      </span>
                    </div>
                    <div className="flex justify-between pt-1 text-base font-extrabold text-slate-950">
                      <span>To pay</span>
                      <span>{formatCurrency(total)}</span>
                    </div>
                  </div>
                  <button
                    disabled={busy || Boolean(rxRequired && !prescriptionUrl)}
                    className="btn-primary mt-4 w-full justify-center py-3.5"
                  >
                    {busy
                      ? "Placing your order…"
                      : user
                        ? "Place order"
                        : "Sign in to checkout"}
                    <ChevronRight className="h-4 w-4" />
                  </button>
                  <p className="mt-2 flex items-center justify-center gap-1 text-[10px] text-slate-400">
                    <ShieldCheck className="h-3 w-3" />
                    Secure checkout · Sold by {cart.storeName}
                  </p>
                </div>
              </form>
            )}
          </aside>
        </div>
      )}

      {placedOrder && (
        <div className="fixed inset-0 z-[80] grid place-items-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="animate-fade-up w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-2xl">
            <span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-emerald-100">
              <CheckCircle2 className="h-11 w-11 text-emerald-600" />
            </span>
            <p className="mt-5 text-xs font-bold uppercase tracking-widest text-emerald-600">
              Order confirmed
            </p>
            <h2 className="mt-2 text-2xl font-extrabold">
              Thank you, {placedOrder.deliveryName.split(" ")[0]}!
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Your order has been sent to{" "}
              <strong>{placedOrder.store.name}</strong>. We&apos;ll keep you
              updated at every step.
            </p>
            <div className="mt-5 rounded-2xl bg-slate-50 p-4">
              <span className="text-xs text-slate-500">Order code</span>
              <strong className="mt-1 block text-2xl tracking-wider text-slate-950">
                {placedOrder.orderCode}
              </strong>
              <span className="mt-2 block text-sm font-semibold text-red-600">
                {formatCurrency(placedOrder.totalAmount)} ·{" "}
                {placedOrder.paymentMethod === "COD"
                  ? "Cash on delivery"
                  : "UPI on delivery"}
              </span>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                onClick={() => setPlacedOrder(null)}
                className="btn-secondary"
              >
                Continue shopping
              </button>
              <Link
                href={`/dashboard?order=${placedOrder.orderCode}`}
                className="btn-primary"
              >
                Track order
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
