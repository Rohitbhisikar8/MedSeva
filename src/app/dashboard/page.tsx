import { Suspense } from "react";
import type { Metadata } from "next";
import { DashboardClient } from "@/components/dashboard/dashboard-client";

export const metadata: Metadata = {
  title: "Dashboard | Med Seva",
  description:
    "Manage Med Seva orders, pharmacy inventory, deliveries and platform operations.",
};

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-100" />}>
      <DashboardClient />
    </Suspense>
  );
}
