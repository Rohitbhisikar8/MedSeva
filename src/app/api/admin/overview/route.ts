import { sql } from "drizzle-orm";
import { db } from "@/db";
import { pharmacyOrders, pharmacyStores, users } from "@/db/schema";
import { ok, route } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { listOrdersFor } from "@/server/orders";

export async function GET() {
  return route(async () => {
    await requireUser(["ROLE_ADMIN"]);
    const [
      userRows,
      storeRows,
      orderRows,
      statusRows,
      revenueRows,
      pendingStoreRows,
      pendingRiderRows,
    ] = await Promise.all([
      db
        .select({ role: users.role, count: sql<number>`count(*)::int` })
        .from(users)
        .groupBy(users.role),
      db
        .select({
          status: pharmacyStores.status,
          count: sql<number>`count(*)::int`,
        })
        .from(pharmacyStores)
        .groupBy(pharmacyStores.status),
      db.select({ count: sql<number>`count(*)::int` }).from(pharmacyOrders),
      db
        .select({
          status: pharmacyOrders.status,
          count: sql<number>`count(*)::int`,
        })
        .from(pharmacyOrders)
        .groupBy(pharmacyOrders.status),
      db
        .select({
          revenue: sql<string>`coalesce(sum(${pharmacyOrders.totalAmount}), 0)::text`,
        })
        .from(pharmacyOrders)
        .where(sql`${pharmacyOrders.status} = 'DELIVERED'`),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(pharmacyStores)
        .where(sql`${pharmacyStores.status} = 'PENDING'`),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(users)
        .where(
          sql`${users.role} = 'ROLE_RIDER' and ${users.isVerified} = false`,
        ),
    ]);

    const statusCounts = Object.fromEntries(
      statusRows.map((row) => [row.status, row.count]),
    );
    const activeOrders = [
      "PLACED",
      "ACCEPTED",
      "PACKED",
      "OUT_FOR_DELIVERY",
    ].reduce((sum, status) => sum + (statusCounts[status] ?? 0), 0);
    return ok({
      totalUsers: userRows.reduce((sum, row) => sum + row.count, 0),
      usersByRole: Object.fromEntries(
        userRows.map((row) => [row.role, row.count]),
      ),
      totalStores: storeRows.reduce((sum, row) => sum + row.count, 0),
      verifiedStores:
        storeRows.find((row) => row.status === "VERIFIED")?.count ?? 0,
      totalOrders: orderRows[0]?.count ?? 0,
      activeOrders,
      deliveredOrders: statusCounts.DELIVERED ?? 0,
      rejectedOrders:
        (statusCounts.REJECTED ?? 0) + (statusCounts.CANCELLED ?? 0),
      revenue: revenueRows[0]?.revenue ?? "0",
      pendingStores: pendingStoreRows[0]?.count ?? 0,
      pendingRiders: pendingRiderRows[0]?.count ?? 0,
      statusCounts,
      recentOrders: (
        await listOrdersFor(
          {
            id: "",
            role: "ROLE_ADMIN",
            fullName: "",
            email: "",
            phone: "",
            isActive: true,
            isVerified: true,
            isOnline: false,
            createdAt: new Date(),
          },
          null,
        )
      ).slice(0, 8),
    });
  });
}
