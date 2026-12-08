"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Baby,
  BadgeCheck,
  Check,
  ChevronRight,
  Clock3,
  HeartPulse,
  MapPin,
  PackageCheck,
  Pill,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
  Truck,
  Upload,
} from "lucide-react";
import { CartDrawer } from "@/components/cart-drawer";
import {
  EmptyProducts,
  ProductCard,
  ProductSkeleton,
} from "@/components/product-card";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { useToast } from "@/components/providers/toast-provider";
import { api } from "@/lib/api-client";
import { CATEGORIES, formatCurrency } from "@/lib/constants";
import type { Product, Store as StoreType } from "@/lib/types";

const categoryCards = [
  {
    name: "Medicines & Pharmacy",
    icon: Pill,
    title: "Medicines & Pharmacy",
    subtitle: "Prescriptions, OTC & chronic care",
    className: "from-red-50 to-rose-50 text-red-600 border-red-100",
  },
  {
    name: "Kids & Baby Care",
    icon: Baby,
    title: "Kids & Baby Care",
    subtitle: "Diapers, food & gentle essentials",
    className: "from-amber-50 to-orange-50 text-amber-600 border-amber-100",
  },
  {
    name: "Women's Health & Wellness",
    icon: HeartPulse,
    title: "Women's Wellness",
    subtitle: "Period care, nutrition & hygiene",
    className: "from-violet-50 to-fuchsia-50 text-violet-600 border-violet-100",
  },
  {
    name: "Cosmetics & Skincare",
    icon: Sparkles,
    title: "Cosmetics & Skincare",
    subtitle: "Skin, beauty & personal care",
    className: "from-emerald-50 to-teal-50 text-emerald-600 border-emerald-100",
  },
];

type StorefrontProps = { initialQuery?: string; initialCategory?: string };

function getInitialPincode() {
  if (typeof window === "undefined") return "560102";
  try {
    return window.localStorage.getItem("medseva_pincode") || "560102";
  } catch {
    return "560102";
  }
}

export function Storefront({
  initialQuery = "",
  initialCategory = "All",
}: StorefrontProps) {
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState(initialCategory);
  const [pincode, setPincode] = useState(getInitialPincode);
  const [products, setProducts] = useState<Product[]>([]);
  const [stores, setStores] = useState<StoreType[]>([]);
  const [loading, setLoading] = useState(true);
  const [visibleCount, setVisibleCount] = useState(12);
  const { notify } = useToast();

  useEffect(() => {
    try {
      window.localStorage.setItem("medseva_pincode", pincode);
    } catch {
      // Ignore storage write errors
    }
  }, [pincode]);

  useEffect(() => {
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({ pincode });
        if (query.trim()) params.set("q", query.trim());
        if (category !== "All") params.set("category", category);
        const [productData, storeData] = await Promise.all([
          api<Product[]>(`/api/medicines?${params.toString()}`),
          api<StoreType[]>(`/api/stores?pincode=${pincode}`),
        ]);
        setProducts(productData);
        setStores(storeData);
        setVisibleCount(12);
      } catch (caught) {
        notify(
          caught instanceof Error ? caught.message : "Unable to load products.",
          "error",
        );
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => window.clearTimeout(timer);
  }, [query, category, pincode, notify]);

  const title = useMemo(
    () => (category === "All" ? "Health essentials near you" : category),
    [category],
  );

  function chooseCategory(next: string) {
    setCategory(next);
    document
      .getElementById("products")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function resetFilters() {
    setQuery("");
    setCategory("All");
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <SiteHeader
        search={query}
        onSearch={setQuery}
        pincode={pincode}
        onPincodeChange={setPincode}
      />

      <main>
        <section className="relative overflow-hidden bg-white">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(5,150,105,0.09),transparent_35%),radial-gradient(circle_at_10%_90%,rgba(220,38,38,0.07),transparent_35%)]" />
          <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1.12fr_0.88fr] lg:px-8 lg:py-20">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                <BadgeCheck className="h-4 w-4" />
                100% verified local pharmacies
              </div>
              <h1 className="mt-6 max-w-2xl text-4xl font-extrabold leading-[1.08] tracking-tight text-slate-950 sm:text-5xl lg:text-[58px]">
                Your neighbourhood pharmacy,{" "}
                <span className="text-red-600">now at your door.</span>
              </h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-slate-600 sm:text-lg">
                Order genuine medicines and everyday healthcare essentials from
                trusted stores near you. No warehouse. Just your local
                pharmacist, connected.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a href="#products" className="btn-primary px-6 py-3.5">
                  Order medicines
                  <ArrowRight className="h-4 w-4" />
                </a>
                <button
                  onClick={() => {
                    document
                      .getElementById("products")
                      ?.scrollIntoView({ behavior: "smooth" });
                    notify(
                      "Add Rx medicines to cart, then attach your prescription at checkout.",
                    );
                  }}
                  className="btn-secondary px-6 py-3.5"
                >
                  <Upload className="h-4 w-4" />
                  Upload prescription
                </button>
              </div>
              <div className="mt-9 flex flex-wrap gap-x-7 gap-y-3 text-sm text-slate-600">
                <span className="flex items-center gap-2">
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-emerald-100 text-emerald-600">
                    <Check className="h-4 w-4" />
                  </span>
                  Genuine products
                </span>
                <span className="flex items-center gap-2">
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-emerald-100 text-emerald-600">
                    <Check className="h-4 w-4" />
                  </span>
                  Transparent pricing
                </span>
                <span className="flex items-center gap-2">
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-emerald-100 text-emerald-600">
                    <Check className="h-4 w-4" />
                  </span>
                  Live order tracking
                </span>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-md lg:mx-0">
              <div className="absolute -inset-5 rounded-[40px] bg-gradient-to-br from-red-100/60 via-transparent to-emerald-100/70 blur-2xl" />
              <div className="relative overflow-hidden rounded-[32px] border border-white bg-slate-950 p-5 text-white shadow-2xl shadow-slate-300">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-slate-400">Delivering to</p>
                    <p className="mt-1 flex items-center gap-1 text-sm font-semibold">
                      <MapPin className="h-4 w-4 text-red-400" />
                      HSR Layout, Bengaluru
                    </p>
                  </div>
                  <span className="badge bg-emerald-400/10 text-emerald-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    Nearby stores open
                  </span>
                </div>
                <div className="relative mt-5 h-56 overflow-hidden rounded-2xl bg-slate-800">
                  <div
                    className="absolute inset-0 opacity-20"
                    style={{
                      backgroundImage:
                        "linear-gradient(#94a3b8 1px, transparent 1px), linear-gradient(90deg, #94a3b8 1px, transparent 1px)",
                      backgroundSize: "32px 32px",
                    }}
                  />
                  <svg
                    className="absolute inset-0 h-full w-full"
                    viewBox="0 0 400 230"
                    fill="none"
                  >
                    <path
                      d="M-10 190C75 170 85 80 190 110C280 135 300 70 420 45"
                      stroke="#475569"
                      strokeWidth="12"
                      strokeLinecap="round"
                    />
                    <path
                      d="M-10 190C75 170 85 80 190 110C280 135 300 70 420 45"
                      stroke="#DC2626"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeDasharray="7 8"
                    />
                  </svg>
                  <div className="absolute left-8 top-10 grid h-11 w-11 place-items-center rounded-2xl bg-red-600 shadow-lg shadow-red-950/40">
                    <Store className="h-5 w-5" />
                  </div>
                  <div className="absolute left-8 top-[76px] text-[10px] font-semibold">
                    Your pharmacy
                  </div>
                  <div className="absolute bottom-8 right-10 grid h-11 w-11 place-items-center rounded-full border-4 border-slate-800 bg-emerald-500">
                    <MapPin className="h-5 w-5" />
                  </div>
                  <div className="absolute bottom-5 right-[74px] text-[10px] font-semibold">
                    You
                  </div>
                  <div className="absolute right-24 top-12 grid h-9 w-9 place-items-center rounded-full bg-white text-red-600 shadow-lg">
                    <Truck className="h-4 w-4" />
                  </div>
                </div>
                <div className="mt-4 flex items-center gap-3 rounded-2xl bg-white p-4 text-slate-900">
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-emerald-100 text-emerald-600">
                    <Clock3 className="h-5 w-5" />
                  </span>
                  <div className="flex-1">
                    <p className="text-xs text-slate-500">Estimated delivery</p>
                    <p className="text-lg font-extrabold">28–35 minutes</p>
                  </div>
                  <span className="badge bg-red-50 text-red-600">Live ETA</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="-mt-1 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:-translate-y-7">
            {categoryCards.map((item) => {
              const Icon = item.icon;
              const selected = category === item.name;
              return (
                <button
                  key={item.name}
                  onClick={() => chooseCategory(selected ? "All" : item.name)}
                  className={`rounded-2xl border bg-gradient-to-br p-5 text-left shadow-sm transition hover:-translate-y-1 hover:shadow-lg ${item.className} ${selected ? "ring-2 ring-red-500 ring-offset-2" : ""}`}
                >
                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/80 shadow-sm">
                    <Icon className="h-6 w-6" />
                  </span>
                  <h3 className="mt-4 font-bold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    {item.subtitle}
                  </p>
                  <span className="mt-3 flex items-center gap-1 text-xs font-bold">
                    Shop now
                    <ChevronRight className="h-3.5 w-3.5" />
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section
          id="products"
          className="mx-auto max-w-7xl scroll-mt-36 px-4 pt-8 sm:px-6 lg:px-8"
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-red-600">
                Available near you
              </p>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
                {title}
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                {loading
                  ? "Checking local pharmacy shelves…"
                  : `${products.length} products available from ${stores.length} verified ${stores.length === 1 ? "pharmacy" : "pharmacies"}`}
              </p>
            </div>
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search this collection"
                className="h-10 w-56 rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none focus:border-red-300"
              />
            </div>
          </div>
          <div className="scrollbar-hide mt-6 flex gap-2 overflow-x-auto pb-2">
            <button
              onClick={() => setCategory("All")}
              className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold ${category === "All" ? "bg-slate-950 text-white" : "border border-slate-200 bg-white text-slate-600"}`}
            >
              All products
            </button>
            {CATEGORIES.map((item) => (
              <button
                key={item}
                onClick={() => setCategory(item)}
                className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold ${category === item ? "bg-slate-950 text-white" : "border border-slate-200 bg-white text-slate-600"}`}
              >
                {item === "Women's Health & Wellness"
                  ? "Women's wellness"
                  : item === "Medicines & Pharmacy"
                    ? "Medicines"
                    : item === "Cosmetics & Skincare"
                      ? "Cosmetics"
                      : item}
              </button>
            ))}
          </div>
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {loading ? (
              Array.from({ length: 8 }).map((_, index) => (
                <ProductSkeleton key={index} />
              ))
            ) : products.length === 0 ? (
              <EmptyProducts onReset={resetFilters} />
            ) : (
              products
                .slice(0, visibleCount)
                .map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))
            )}
          </div>
          {!loading && visibleCount < products.length && (
            <div className="mt-9 text-center">
              <button
                onClick={() => setVisibleCount((count) => count + 12)}
                className="btn-secondary px-8"
              >
                Load more products
                <ChevronRight className="h-4 w-4" />
              </button>
              <p className="mt-2 text-xs text-slate-400">
                Showing {Math.min(visibleCount, products.length)} of{" "}
                {products.length}
              </p>
            </div>
          )}
        </section>

        <section className="mx-auto mt-20 max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-emerald-600">
                Hyperlocal & verified
              </p>
              <h2 className="mt-2 text-2xl font-extrabold text-slate-950">
                Pharmacies near you
              </h2>
            </div>
            <span className="hidden text-sm text-slate-500 sm:block">
              Sorted by fastest delivery
            </span>
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {stores.map((store) => (
              <article
                key={store.id}
                className="card p-5 transition hover:shadow-lg"
              >
                <div className="flex items-start gap-3">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-red-50 text-red-600">
                    <Store className="h-6 w-6" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-bold leading-5 text-slate-900">
                        {store.name}
                      </h3>
                      <span className="flex shrink-0 items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 text-xs font-bold text-emerald-700">
                        <Star className="h-3 w-3 fill-emerald-600" />
                        {store.rating}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-1 text-xs text-slate-500">
                      {store.addressLine}, {store.city}
                    </p>
                  </div>
                </div>
                <div className="mt-4 flex items-center gap-4 border-t border-slate-100 pt-4 text-xs text-slate-600">
                  <span className="flex items-center gap-1">
                    <Clock3 className="h-3.5 w-3.5 text-emerald-600" />
                    {store.etaMinutes} mins
                  </span>
                  <span className="flex items-center gap-1">
                    <PackageCheck className="h-3.5 w-3.5 text-red-500" />
                    {store.inventoryCount} products
                  </span>
                  <span className="ml-auto font-semibold text-slate-800">
                    {formatCurrency(store.deliveryFee)} delivery
                  </span>
                </div>
                <div className="mt-3 flex items-center justify-between text-[11px]">
                  <span className="flex items-center gap-1 font-semibold text-emerald-600">
                    <BadgeCheck className="h-3.5 w-3.5" />
                    License verified
                  </span>
                  <span className="text-slate-400">
                    {store.openingTime}–{store.closingTime}
                  </span>
                </div>
              </article>
            ))}
            {!loading && stores.length === 0 && (
              <div className="col-span-full rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                No verified pharmacies are accepting orders in this pincode yet.
              </div>
            )}
          </div>
        </section>

        <section className="mx-auto mt-20 max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="overflow-hidden rounded-[32px] bg-slate-950 text-white">
            <div className="grid gap-8 p-8 md:grid-cols-[1fr_1.4fr] md:p-12">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-emerald-400">
                  Simple, safe, local
                </p>
                <h2 className="mt-3 text-3xl font-extrabold leading-tight">
                  From your pharmacist to your home in 3 simple steps.
                </h2>
                <p className="mt-4 text-sm leading-6 text-slate-400">
                  We connect you directly with licensed stores. Your medicines
                  never sit in a central warehouse.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                {[
                  {
                    icon: Search,
                    title: "Find & compare",
                    text: "Search by brand or salt and compare nearby stores.",
                  },
                  {
                    icon: Upload,
                    title: "Upload & order",
                    text: "Attach a prescription if needed and check out securely.",
                  },
                  {
                    icon: Truck,
                    title: "Track delivery",
                    text: "Follow acceptance, packing and doorstep delivery.",
                  },
                ].map((step, index) => {
                  const Icon = step.icon;
                  return (
                    <div
                      key={step.title}
                      className="rounded-2xl bg-white/5 p-5"
                    >
                      <div className="flex items-center justify-between">
                        <Icon className="h-6 w-6 text-red-400" />
                        <span className="text-2xl font-black text-white/10">
                          0{index + 1}
                        </span>
                      </div>
                      <h3 className="mt-4 text-sm font-bold">{step.title}</h3>
                      <p className="mt-2 text-xs leading-5 text-slate-400">
                        {step.text}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto mt-10 max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-5 rounded-3xl border border-emerald-100 bg-emerald-50 p-7 sm:flex-row sm:items-center">
            <div className="flex items-center gap-4">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-emerald-600 text-white">
                <ShieldCheck className="h-6 w-6" />
              </span>
              <div>
                <h3 className="font-bold text-slate-900">
                  Are you a local pharmacy or delivery partner?
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Grow your neighbourhood business with Med Seva.
                </p>
              </div>
            </div>
            <a href="/dashboard" className="btn-green shrink-0">
              Partner with us
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </section>
      </main>
      <SiteFooter />
      <CartDrawer />
    </div>
  );
}