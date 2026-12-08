"use client";

import { useState } from "react";
import {
  Baby,
  Check,
  HeartPulse,
  Package,
  Pill,
  Plus,
  Sparkles,
  Star,
  Store,
} from "lucide-react";
import { useCart } from "@/components/providers/cart-provider";
import { useToast } from "@/components/providers/toast-provider";
import { formatCurrency } from "@/lib/constants";
import type { Offer, Product } from "@/lib/types";

export function CategoryVisual({
  category,
  className = "h-10 w-10",
}: {
  category: string;
  className?: string;
}) {
  if (category === "Kids & Baby Care") return <Baby className={className} />;
  if (category === "Women's Health & Wellness")
    return <HeartPulse className={className} />;
  if (category === "Cosmetics & Skincare")
    return <Sparkles className={className} />;
  return <Pill className={className} />;
}

export function categoryTone(category: string) {
  if (category === "Kids & Baby Care") return "bg-amber-50 text-amber-600";
  if (category === "Women's Health & Wellness")
    return "bg-violet-50 text-violet-600";
  if (category === "Cosmetics & Skincare")
    return "bg-emerald-50 text-emerald-600";
  return "bg-red-50 text-red-600";
}

export function ProductCard({ product }: { product: Product }) {
  const availableOffers = product.offers.filter((offer) => offer.stockQty > 0);
  const [selectedId, setSelectedId] = useState(
    availableOffers[0]?.inventoryId ?? product.offers[0]?.inventoryId,
  );
  const [added, setAdded] = useState(false);
  const offer =
    product.offers.find((item) => item.inventoryId === selectedId) ??
    product.offers[0];
  const { addItem } = useCart();
  const { notify } = useToast();
  if (!offer) return null;
  const discount = Math.max(
    0,
    Math.round((1 - Number(offer.price) / Number(product.mrp)) * 100),
  );

  function add() {
    const line = {
      inventoryId: offer.inventoryId,
      medicineId: product.id,
      name: product.name,
      category: product.category,
      storeId: offer.storeId,
      storeName: offer.storeName,
      price: Number(offer.price),
      mrp: Number(product.mrp),
      stockQty: offer.stockQty,
      prescriptionRequired: offer.prescriptionRequired,
      deliveryFee: Number(offer.deliveryFee),
      packSize: product.packSize,
    };
    const result = addItem(line);
    if (result === "different-store") {
      const replace = window.confirm(
        "Your cart has items from another pharmacy. Clear it and add this item?",
      );
      if (replace) {
        addItem(line, 1, true);
        notify(`Cart switched to ${offer.storeName}.`);
      } else return;
    } else notify(`${product.name} added to cart.`);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1600);
  }

  return (
    <article className="group card flex h-full flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-200/70">
      <div
        className={`relative grid h-40 place-items-center ${categoryTone(product.category)}`}
      >
        <CategoryVisual
          category={product.category}
          className="h-14 w-14 opacity-80 transition group-hover:scale-110"
        />
        <div className="absolute left-3 top-3 flex gap-1.5">
          {offer.prescriptionRequired && (
            <span className="badge bg-slate-900 text-white">Rx required</span>
          )}
          {discount >= 10 && (
            <span className="badge bg-white text-emerald-700 shadow-sm">
              {discount}% off
            </span>
          )}
        </div>
        <span className="absolute bottom-3 right-3 rounded-lg bg-white/90 px-2 py-1 text-[10px] font-medium text-slate-600 backdrop-blur">
          {product.packSize}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center gap-1 text-[11px] text-slate-500">
          <Store className="h-3 w-3" />
          <span className="truncate">{offer.storeName}</span>
          <span className="ml-auto flex items-center gap-0.5 font-semibold text-slate-700">
            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
            {offer.storeRating}
          </span>
        </div>
        <h3 className="mt-2 line-clamp-2 min-h-10 text-[15px] font-bold leading-5 text-slate-900">
          {product.name}
        </h3>
        <p
          className="mt-1 line-clamp-1 text-xs text-slate-500"
          title={product.saltComposition}
        >
          {product.saltComposition}
        </p>
        <p className="mt-1 text-[11px] text-slate-400">
          By {product.manufacturer}
        </p>

        {product.offers.length > 1 && (
          <select
            aria-label="Choose pharmacy"
            value={selectedId}
            onChange={(event) => setSelectedId(event.target.value)}
            className="mt-3 h-8 w-full rounded-lg border border-slate-200 bg-slate-50 px-2 text-[11px] text-slate-600 outline-none"
          >
            {product.offers.map((item: Offer) => (
              <option key={item.inventoryId} value={item.inventoryId}>
                {item.stockQty ? "" : "Out of stock · "}
                {item.storeName} · {formatCurrency(item.price)}
              </option>
            ))}
          </select>
        )}

        <div className="mt-auto pt-4">
          <div className="flex items-end justify-between">
            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-lg font-extrabold text-slate-950">
                  {formatCurrency(offer.price)}
                </span>
                {Number(product.mrp) > Number(offer.price) && (
                  <span className="text-xs text-slate-400 line-through">
                    {formatCurrency(product.mrp)}
                  </span>
                )}
              </div>
              <p
                className={`mt-0.5 text-[11px] font-medium ${offer.stockQty > 0 ? "text-emerald-600" : "text-red-600"}`}
              >
                {offer.stockQty > 5
                  ? `In stock · ${offer.etaMinutes} min`
                  : offer.stockQty > 0
                    ? `Only ${offer.stockQty} left · ${offer.etaMinutes} min`
                    : "Currently unavailable"}
              </p>
            </div>
            <button
              onClick={add}
              disabled={offer.stockQty === 0}
              className={`grid h-10 w-10 place-items-center rounded-xl transition ${added ? "bg-emerald-600 text-white" : "bg-red-600 text-white hover:bg-red-700"}`}
              aria-label={`Add ${product.name} to cart`}
            >
              {added ? (
                <Check className="h-5 w-5" />
              ) : (
                <Plus className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

export function ProductSkeleton() {
  return (
    <div className="card h-[370px] animate-pulse overflow-hidden">
      <div className="h-40 bg-slate-100" />
      <div className="space-y-3 p-4">
        <div className="h-3 w-1/2 rounded bg-slate-100" />
        <div className="h-5 w-4/5 rounded bg-slate-100" />
        <div className="h-3 w-full rounded bg-slate-100" />
        <div className="h-9 w-full rounded bg-slate-100" />
      </div>
    </div>
  );
}

export function EmptyProducts({ onReset }: { onReset: () => void }) {
  return (
    <div className="col-span-full rounded-3xl border border-dashed border-slate-300 bg-white py-16 text-center">
      <Package className="mx-auto h-12 w-12 text-slate-300" />
      <h3 className="mt-4 text-lg font-bold">No products found</h3>
      <p className="mt-1 text-sm text-slate-500">
        Try another search or switch your delivery pincode.
      </p>
      <button onClick={onReset} className="btn-secondary mt-5">
        Clear filters
      </button>
    </div>
  );
}
