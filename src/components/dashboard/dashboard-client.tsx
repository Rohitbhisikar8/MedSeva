"use client";

import { LayoutDashboard, LockKeyhole, ShieldCheck } from "lucide-react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { AdminDashboard } from "@/components/dashboard/admin-dashboard";
import { CustomerDashboard } from "@/components/dashboard/customer-dashboard";
import { PharmacistDashboard } from "@/components/dashboard/pharmacist-dashboard";
import { RiderDashboard } from "@/components/dashboard/rider-dashboard";
import { useAuth } from "@/components/providers/auth-provider";

export function DashboardClient() {
  const { user, loading, openAuth } = useAuth();

  return (
    <div className="min-h-screen bg-slate-100">
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {loading ? (
          <div className="h-96 animate-pulse rounded-3xl bg-slate-200" />
        ) : !user ? (
          <div className="mx-auto max-w-lg py-16 text-center">
            <span className="mx-auto grid h-20 w-20 place-items-center rounded-3xl bg-slate-950 text-white">
              <LockKeyhole className="h-9 w-9" />
            </span>
            <h1 className="mt-6 text-3xl font-extrabold">
              Sign in to your dashboard
            </h1>
            <p className="mt-3 text-sm leading-6 text-slate-500">
              Customers, pharmacies, riders and admins each get a secure,
              role-specific workspace.
            </p>
            <button onClick={openAuth} className="btn-primary mt-6 px-8 py-3">
              Sign in to Med Seva
            </button>
            <div className="mt-8 grid grid-cols-2 gap-3 text-left">
              {[
                { icon: LayoutDashboard, text: "Track your orders" },
                { icon: ShieldCheck, text: "Manage verified store" },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.text}
                    className="card flex items-center gap-3 p-4 text-sm font-medium"
                  >
                    <Icon className="h-5 w-5 text-red-500" />
                    {item.text}
                  </div>
                );
              })}
            </div>
          </div>
        ) : user.role === "ROLE_CUSTOMER" ? (
          <CustomerDashboard name={user.fullName} />
        ) : user.role === "ROLE_PHARMACIST" ? (
          <PharmacistDashboard name={user.fullName} />
        ) : user.role === "ROLE_RIDER" ? (
          <RiderDashboard
            name={user.fullName}
            verified={user.isVerified}
            initialOnline={Boolean(user.isOnline)}
          />
        ) : (
          <AdminDashboard name={user.fullName} />
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
