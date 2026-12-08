"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ChevronDown,
  LayoutDashboard,
  MapPin,
  Menu,
  Search,
  ShoppingCart,
  UserRound,
  X,
} from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { useCart } from "@/components/providers/cart-provider";

type SiteHeaderProps = {
  search?: string;
  onSearch?: (value: string) => void;
  pincode?: string;
  onPincodeChange?: (value: string) => void;
};

const roleLabels = {
  ROLE_CUSTOMER: "Customer",
  ROLE_PHARMACIST: "Pharmacy dashboard",
  ROLE_RIDER: "Rider dashboard",
  ROLE_ADMIN: "Admin dashboard",
};

export function SiteHeader({
  search = "",
  onSearch,
  pincode = "560102",
  onPincodeChange,
}: SiteHeaderProps) {
  const { user, openAuth, logout } = useAuth();
  const { itemCount, setDrawerOpen } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [localSearch, setLocalSearch] = useState(search);
  const router = useRouter();

  function submitSearch(event: React.FormEvent) {
    event.preventDefault();
    if (onSearch) onSearch(localSearch);
    else router.push(`/?q=${encodeURIComponent(localSearch)}`);
  }

  return (
    <>
      <div className="bg-slate-950 px-4 py-2 text-center text-xs text-slate-200">
        <span className="font-medium text-emerald-400">
          ● Live in Bengaluru
        </span>
        <span className="mx-2 text-slate-600">|</span>
        Genuine medicines from verified neighbourhood pharmacies
      </div>
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-xl">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8">
          <button
            className="rounded-lg p-2 hover:bg-slate-100 lg:hidden"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Menu"
          >
            {menuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
          <Link href="/" className="flex shrink-0 items-center gap-2">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-red-600 text-xl font-bold text-white shadow-lg shadow-red-600/20">
              ✚
            </span>
            <span>
              <span className="block text-xl font-extrabold tracking-tight text-slate-950">
                Med <span className="text-red-600">Seva</span>
              </span>
              <span className="block text-[9px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                Health, nearby
              </span>
            </span>
          </Link>

          <div className="relative hidden shrink-0 xl:block">
            <MapPin className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-red-600" />
            <select
              aria-label="Delivery pincode"
              value={pincode}
              onChange={(event) => onPincodeChange?.(event.target.value)}
              className="h-10 appearance-none rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-8 text-sm font-medium text-slate-700 outline-none focus:border-red-400"
            >
              <option value="560102">HSR · 560102</option>
              <option value="560038">Indiranagar · 560038</option>
              <option value="560034">Koramangala · 560034</option>
              <option value="560078">JP Nagar · 560078</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-3 h-4 w-4 text-slate-400" />
          </div>

          <form
            onSubmit={submitSearch}
            className="relative hidden flex-1 md:block"
          >
            <Search className="absolute left-3.5 top-3 h-5 w-5 text-slate-400" />
            <input
              value={onSearch ? search : localSearch}
              onChange={(event) =>
                onSearch
                  ? onSearch(event.target.value)
                  : setLocalSearch(event.target.value)
              }
              placeholder="Search medicines, salts, baby care, skincare…"
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-11 pr-4 text-sm outline-none transition focus:border-red-400 focus:bg-white focus:ring-4 focus:ring-red-500/5"
            />
          </form>

          <div className="ml-auto flex items-center gap-1.5">
            <button
              onClick={() => setDrawerOpen(true)}
              className="relative rounded-xl p-2.5 text-slate-700 transition hover:bg-red-50 hover:text-red-600"
              aria-label="Open cart"
            >
              <ShoppingCart className="h-5 w-5" />
              {itemCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white ring-2 ring-white">
                  {itemCount}
                </span>
              )}
            </button>
            {user ? (
              <div className="relative">
                <button
                  onClick={() => setAccountOpen(!accountOpen)}
                  className="flex items-center gap-2 rounded-xl border border-slate-200 py-1.5 pl-1.5 pr-3 hover:border-red-200"
                >
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-100 text-sm font-bold text-emerald-700">
                    {user.fullName.charAt(0)}
                  </span>
                  <span className="hidden text-left lg:block">
                    <span className="block max-w-28 truncate text-xs font-semibold text-slate-800">
                      {user.fullName}
                    </span>
                    <span className="block text-[10px] text-slate-500">
                      {roleLabels[user.role]}
                    </span>
                  </span>
                </button>
                {accountOpen && (
                  <div className="absolute right-0 top-14 w-56 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
                    <Link
                      href="/dashboard"
                      onClick={() => setAccountOpen(false)}
                      className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50"
                    >
                      <LayoutDashboard className="h-4 w-4" />
                      My dashboard
                    </Link>
                    <button
                      onClick={() => {
                        void logout();
                        setAccountOpen(false);
                      }}
                      className="w-full rounded-xl px-3 py-2.5 text-left text-sm text-red-600 hover:bg-red-50"
                    >
                      Sign out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                onClick={openAuth}
                className="btn-primary ml-1 hidden sm:inline-flex"
              >
                <UserRound className="h-4 w-4" />
                Sign in
              </button>
            )}
          </div>
        </div>
        <div className="border-t border-slate-100 px-4 py-2 md:hidden">
          <form onSubmit={submitSearch} className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={onSearch ? search : localSearch}
              onChange={(event) =>
                onSearch
                  ? onSearch(event.target.value)
                  : setLocalSearch(event.target.value)
              }
              placeholder="Search medicines & health products"
              className="h-9 w-full rounded-lg bg-slate-100 pl-9 pr-3 text-sm outline-none"
            />
          </form>
        </div>
        {menuOpen && (
          <div className="border-t border-slate-100 bg-white p-4 lg:hidden">
            <label className="label">Delivery pincode</label>
            <select
              value={pincode}
              onChange={(event) => onPincodeChange?.(event.target.value)}
              className="input mb-3"
            >
              <option value="560102">HSR Layout · 560102</option>
              <option value="560038">Indiranagar · 560038</option>
              <option value="560034">Koramangala · 560034</option>
              <option value="560078">JP Nagar · 560078</option>
            </select>
            {!user && (
              <button
                onClick={() => {
                  openAuth();
                  setMenuOpen(false);
                }}
                className="btn-primary w-full justify-center"
              >
                Sign in / Register
              </button>
            )}
            <Link
              href="/dashboard"
              className="mt-2 block rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              My dashboard
            </Link>
          </div>
        )}
      </header>
    </>
  );
}
