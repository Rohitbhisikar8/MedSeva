"use client";

import { useState } from "react";
import {
  Bike,
  CalendarClock,
  CheckCheck,
  ClipboardCheck,
  ExternalLink,
  FileCheck2,
  MapPin,
  Navigation,
  PackageCheck,
  Phone,
  Store,
  UserRound,
  XCircle,
} from "lucide-react";
import { StatusBadge, OrderStatusTracker } from "@/components/order-status";
import { useToast } from "@/components/providers/toast-provider";
import { api } from "@/lib/api-client";
import { formatCurrency, statusLabel } from "@/lib/constants";
import type { Order, Role } from "@/lib/types";

type OrderCardProps = {
  order: Order;
  role: Role;
  onRefresh?: () => void;
  highlighted?: boolean;
};

export function OrderCard({
  order,
  role,
  onRefresh,
  highlighted,
}: OrderCardProps) {
  const [busy, setBusy] = useState("");
  const { notify } = useToast();
  const needsPrescription = order.items.some(
    (item) => item.prescriptionRequired,
  );

  async function advance(action: string, reason?: string) {
    setBusy(action);
    try {
      await api(`/api/orders/${order.id}/advance`, {
        method: "PATCH",
        body: JSON.stringify({ action, reason }),
      });
      notify(
        `Order ${order.orderCode}: ${statusLabel(action === "VERIFY_PRESCRIPTION" ? "PLACED" : action)}.`,
      );
      onRefresh?.();
    } catch (caught) {
      notify(
        caught instanceof Error ? caught.message : "Unable to update order.",
        "error",
      );
    } finally {
      setBusy("");
    }
  }

  async function assignRider() {
    setBusy("ASSIGN");
    try {
      await api(`/api/orders/${order.id}/assign`, {
        method: "PATCH",
        body: JSON.stringify({}),
      });
      notify("An available rider has been assigned.");
      onRefresh?.();
    } catch (caught) {
      notify(
        caught instanceof Error ? caught.message : "Unable to assign rider.",
        "error",
      );
    } finally {
      setBusy("");
    }
  }

  function reject() {
    const reason = window.prompt(
      "Reason for rejection",
      "Items unavailable at the pharmacy",
    );
    if (reason !== null) void advance("REJECT", reason);
  }

  function cancel() {
    const reason = window.prompt("Why are you cancelling?", "Changed my mind");
    if (reason !== null) void advance("CANCEL", reason);
  }

  return (
    <article
      id={`order-${order.orderCode}`}
      className={`card overflow-hidden ${highlighted ? "ring-2 ring-red-500 ring-offset-2" : ""}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 bg-slate-50/60 px-5 py-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-extrabold tracking-wide text-slate-900">
              {order.orderCode}
            </h3>
            <StatusBadge status={order.status} />
          </div>
          <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
            <CalendarClock className="h-3.5 w-3.5" />
            {new Date(order.placedAt).toLocaleString("en-IN", {
              dateStyle: "medium",
              timeStyle: "short",
            })}
          </p>
        </div>
        <div className="text-right">
          <strong className="text-lg text-slate-950">
            {formatCurrency(order.totalAmount)}
          </strong>
          <p className="text-[11px] text-slate-500">
            {order.paymentMethod === "COD"
              ? "Cash on delivery"
              : "UPI on delivery"}{" "}
            · {order.paymentStatus}
          </p>
        </div>
      </div>

      <div className="px-5 py-4">
        <OrderStatusTracker status={order.status} />
        {order.rejectionReason && (
          <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
            Reason: {order.rejectionReason}
          </p>
        )}

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Items
            </h4>
            <div className="mt-2 space-y-2">
              {order.items.map((item) => (
                <div
                  key={item.id}
                  className="flex justify-between gap-3 text-sm"
                >
                  <span className="text-slate-700">
                    {item.medicineName}{" "}
                    <span className="text-slate-400">× {item.quantity}</span>
                    {item.prescriptionRequired && (
                      <span className="ml-1 text-[10px] font-bold text-red-500">
                        Rx
                      </span>
                    )}
                  </span>
                  <span className="shrink-0 font-medium">
                    {formatCurrency(item.lineTotal)}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div className="space-y-3 text-xs text-slate-600">
            {role !== "ROLE_PHARMACIST" && (
              <p className="flex gap-2">
                <Store className="h-4 w-4 shrink-0 text-red-500" />
                <span>
                  <strong>{order.store.name}</strong>
                  <br />
                  {order.store.addressLine}, {order.store.city} ·{" "}
                  {order.store.phone}
                </span>
              </p>
            )}
            {role !== "ROLE_CUSTOMER" && (
              <p className="flex gap-2">
                <UserRound className="h-4 w-4 shrink-0 text-violet-500" />
                <span>
                  <strong>{order.customer.fullName}</strong> ·{" "}
                  {order.customer.phone}
                </span>
              </p>
            )}
            <p className="flex gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>
                {order.deliveryAddressLine}, {order.deliveryCity},{" "}
                {order.deliveryState} – {order.deliveryPincode}
              </span>
            </p>
            {order.rider && (
              <p className="flex gap-2">
                <Bike className="h-4 w-4 shrink-0 text-orange-500" />
                <span>
                  <strong>{order.rider.fullName}</strong> · {order.rider.phone}
                </span>
              </p>
            )}
          </div>
        </div>

        {needsPrescription &&
          order.prescriptionUrl &&
          role !== "ROLE_CUSTOMER" && (
            <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-violet-50 p-3 text-xs">
              <FileCheck2 className="h-5 w-5 text-violet-600" />
              <span className="font-medium text-violet-800">
                Prescription{" "}
                {order.prescriptionVerified
                  ? "verified"
                  : "awaiting pharmacist review"}
              </span>
              <a
                href={order.prescriptionUrl}
                target="_blank"
                rel="noreferrer"
                className="ml-auto flex items-center gap-1 font-bold text-violet-700 hover:underline"
              >
                View document
                <ExternalLink className="h-3 w-3" />
              </a>
              {role === "ROLE_PHARMACIST" &&
                !order.prescriptionVerified &&
                order.status === "PLACED" && (
                  <button
                    onClick={() => void advance("VERIFY_PRESCRIPTION")}
                    disabled={Boolean(busy)}
                    className="btn-green px-3 py-1.5 text-xs"
                  >
                    <ClipboardCheck className="h-3.5 w-3.5" />
                    Verify Rx
                  </button>
                )}
            </div>
          )}

        <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
          {role === "ROLE_CUSTOMER" && order.status === "PLACED" && (
            <button
              onClick={cancel}
              disabled={Boolean(busy)}
              className="btn-secondary px-3 py-2 text-xs text-red-600"
            >
              <XCircle className="h-3.5 w-3.5" />
              Cancel order
            </button>
          )}
          {role === "ROLE_PHARMACIST" && order.status === "PLACED" && (
            <>
              <button
                onClick={() => void advance("ACCEPT")}
                disabled={
                  Boolean(busy) ||
                  (needsPrescription && !order.prescriptionVerified)
                }
                className="btn-green px-3 py-2 text-xs"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Accept order
              </button>
              <button
                onClick={reject}
                disabled={Boolean(busy)}
                className="btn-secondary px-3 py-2 text-xs text-red-600"
              >
                Reject / out of stock
              </button>
            </>
          )}
          {role === "ROLE_PHARMACIST" &&
            ["ACCEPTED", "PACKED"].includes(order.status) &&
            !order.riderId && (
              <button
                onClick={() => void assignRider()}
                disabled={Boolean(busy)}
                className="btn-secondary px-3 py-2 text-xs"
              >
                <Bike className="h-3.5 w-3.5" />
                {busy === "ASSIGN" ? "Finding rider…" : "Assign online rider"}
              </button>
            )}
          {role === "ROLE_PHARMACIST" && order.status === "ACCEPTED" && (
            <button
              onClick={() => void advance("PACK")}
              disabled={Boolean(busy)}
              className="btn-primary px-3 py-2 text-xs"
            >
              <PackageCheck className="h-3.5 w-3.5" />
              Mark packed
            </button>
          )}
          {role === "ROLE_RIDER" && order.status === "PACKED" && (
            <button
              onClick={() => void advance("PICKUP")}
              disabled={Boolean(busy)}
              className="btn-primary px-3 py-2 text-xs"
            >
              <PackageCheck className="h-3.5 w-3.5" />
              Confirm pickup
            </button>
          )}
          {role === "ROLE_RIDER" && order.status === "OUT_FOR_DELIVERY" && (
            <button
              onClick={() => void advance("DELIVER")}
              disabled={Boolean(busy)}
              className="btn-green px-3 py-2 text-xs"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark delivered
            </button>
          )}
          {role === "ROLE_RIDER" && (
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${order.deliveryAddressLine}, ${order.deliveryCity}`)}`}
              target="_blank"
              rel="noreferrer"
              className="btn-secondary px-3 py-2 text-xs"
            >
              <Navigation className="h-3.5 w-3.5" />
              Navigate
            </a>
          )}
          <a
            href={`tel:${role === "ROLE_PHARMACIST" ? order.customer.phone : order.store.phone}`}
            className="btn-secondary ml-auto px-3 py-2 text-xs"
          >
            <Phone className="h-3.5 w-3.5" />
            Call {role === "ROLE_PHARMACIST" ? "customer" : "pharmacy"}
          </a>
        </div>
      </div>
    </article>
  );
}
