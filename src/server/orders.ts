import { and, desc, eq, inArray, or } from "drizzle-orm";
import { db } from "@/db";
import {
  orderItems,
  orderStatusHistory,
  pharmacyOrders,
  pharmacyStores,
  users,
} from "@/db/schema";
import type { SafeUser } from "@/lib/auth";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function orderIdentifierCondition(identifier: string) {
  return UUID_PATTERN.test(identifier)
    ? or(
        eq(pharmacyOrders.id, identifier),
        eq(pharmacyOrders.orderCode, identifier.toUpperCase()),
      )
    : eq(pharmacyOrders.orderCode, identifier.toUpperCase());
}

export async function getOrderDetails(identifier: string) {
  const [base] = await db
    .select({
      order: pharmacyOrders,
      store: pharmacyStores,
      customer: {
        id: users.id,
        fullName: users.fullName,
        email: users.email,
        phone: users.phone,
      },
    })
    .from(pharmacyOrders)
    .innerJoin(pharmacyStores, eq(pharmacyStores.id, pharmacyOrders.storeId))
    .innerJoin(users, eq(users.id, pharmacyOrders.customerId))
    .where(orderIdentifierCondition(identifier))
    .limit(1);

  if (!base) return null;

  const [items, history, riderRows] = await Promise.all([
    db.select().from(orderItems).where(eq(orderItems.orderId, base.order.id)),
    db
      .select()
      .from(orderStatusHistory)
      .where(eq(orderStatusHistory.orderId, base.order.id))
      .orderBy(orderStatusHistory.createdAt),
    base.order.riderId
      ? db
          .select({
            id: users.id,
            fullName: users.fullName,
            phone: users.phone,
            isOnline: users.isOnline,
          })
          .from(users)
          .where(eq(users.id, base.order.riderId))
          .limit(1)
      : Promise.resolve([]),
  ]);

  return {
    ...base.order,
    store: base.store,
    customer: base.customer,
    rider: riderRows[0] ?? null,
    items,
    history,
  };
}

export async function listOrdersFor(
  user: SafeUser,
  statusFilter?: string | null,
) {
  const conditions = [];
  if (user.role === "ROLE_CUSTOMER")
    conditions.push(eq(pharmacyOrders.customerId, user.id));
  if (user.role === "ROLE_RIDER")
    conditions.push(eq(pharmacyOrders.riderId, user.id));
  if (user.role === "ROLE_PHARMACIST") {
    const [store] = await db
      .select({ id: pharmacyStores.id })
      .from(pharmacyStores)
      .where(eq(pharmacyStores.ownerId, user.id))
      .limit(1);
    if (!store) return [];
    conditions.push(eq(pharmacyOrders.storeId, store.id));
  }
  if (statusFilter && statusFilter !== "ALL") {
    conditions.push(
      eq(
        pharmacyOrders.status,
        statusFilter as (typeof pharmacyOrders.status.enumValues)[number],
      ),
    );
  }

  const rows = await db
    .select({
      order: pharmacyOrders,
      store: {
        id: pharmacyStores.id,
        name: pharmacyStores.name,
        phone: pharmacyStores.phone,
        addressLine: pharmacyStores.addressLine,
        city: pharmacyStores.city,
        pincode: pharmacyStores.pincode,
        etaMinutes: pharmacyStores.etaMinutes,
      },
      customer: {
        id: users.id,
        fullName: users.fullName,
        phone: users.phone,
        email: users.email,
      },
    })
    .from(pharmacyOrders)
    .innerJoin(pharmacyStores, eq(pharmacyStores.id, pharmacyOrders.storeId))
    .innerJoin(users, eq(users.id, pharmacyOrders.customerId))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(pharmacyOrders.placedAt))
    .limit(100);

  if (rows.length === 0) return [];
  const orderIds = rows.map((row) => row.order.id);
  const riderIds = [
    ...new Set(
      rows.map((row) => row.order.riderId).filter(Boolean) as string[],
    ),
  ];
  const [items, riderRows] = await Promise.all([
    db.select().from(orderItems).where(inArray(orderItems.orderId, orderIds)),
    riderIds.length
      ? db
          .select({
            id: users.id,
            fullName: users.fullName,
            phone: users.phone,
          })
          .from(users)
          .where(inArray(users.id, riderIds))
      : Promise.resolve([]),
  ]);

  return rows.map((row) => ({
    ...row.order,
    store: row.store,
    customer: row.customer,
    rider: riderRows.find((rider) => rider.id === row.order.riderId) ?? null,
    items: items.filter((item) => item.orderId === row.order.id),
  }));
}
