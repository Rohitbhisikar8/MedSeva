"use client";

import { Check, Circle } from "lucide-react";
import { ORDER_FLOW, statusLabel } from "@/lib/constants";

export function OrderStatusTracker({ status }: { status: string }) {
  if (["REJECTED", "CANCELLED"].includes(status)) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
        Order {statusLabel(status).toLowerCase()}. Inventory has been released.
      </div>
    );
  }
  const currentIndex = ORDER_FLOW.indexOf(
    status as (typeof ORDER_FLOW)[number],
  );
  return (
    <div className="py-2">
      <div className="flex items-center">
        {ORDER_FLOW.map((step, index) => {
          const complete = index <= currentIndex;
          const current = index === currentIndex;
          return (
            <div key={step} className="flex flex-1 items-center last:flex-none">
              <div className="flex flex-col items-center">
                <span
                  className={`grid h-8 w-8 place-items-center rounded-full border-2 ${complete ? "border-emerald-600 bg-emerald-600 text-white" : "border-slate-200 bg-white text-slate-300"} ${current ? "ring-4 ring-emerald-100" : ""}`}
                >
                  {complete ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <Circle className="h-3 w-3" />
                  )}
                </span>
                <span
                  className={`mt-2 w-16 text-center text-[9px] font-semibold ${complete ? "text-slate-800" : "text-slate-400"}`}
                >
                  {statusLabel(step)}
                </span>
              </div>
              {index < ORDER_FLOW.length - 1 && (
                <div
                  className={`mx-1 h-0.5 flex-1 ${index < currentIndex ? "bg-emerald-500" : "bg-slate-200"}`}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    PLACED: "bg-blue-50 text-blue-700",
    ACCEPTED: "bg-violet-50 text-violet-700",
    PACKED: "bg-amber-50 text-amber-700",
    OUT_FOR_DELIVERY: "bg-orange-50 text-orange-700",
    DELIVERED: "bg-emerald-50 text-emerald-700",
    REJECTED: "bg-red-50 text-red-700",
    CANCELLED: "bg-slate-100 text-slate-600",
  };
  return (
    <span
      className={`badge ${styles[status] ?? "bg-slate-100 text-slate-600"}`}
    >
      {statusLabel(status)}
    </span>
  );
}
