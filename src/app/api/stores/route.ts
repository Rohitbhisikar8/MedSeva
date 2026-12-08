import { and, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { ensureSeed } from "@/db/seed";
import { pharmacyStores, storeInventory } from "@/db/schema";
import { ok, route } from "@/lib/api";

export async function GET(request: Request) {
  return route(async () => {
    await ensureSeed();
    const { searchParams } = new URL(request.url);
    const pincode = searchParams.get("pincode")?.trim();
    const q = searchParams.get("q")?.trim();
    const conditions = [eq(pharmacyStores.status, "VERIFIED")];
    if (pincode) conditions.push(eq(pharmacyStores.pincode, pincode));
    if (q) {
      conditions.push(
        or(
          ilike(pharmacyStores.name, `%${q}%`),
          ilike(pharmacyStores.addressLine, `%${q}%`),
          ilike(pharmacyStores.pincode, `%${q}%`),
        )!,
      );
    }

    let stores = await db
      .select({
        id: pharmacyStores.id,
        name: pharmacyStores.name,
        slug: pharmacyStores.slug,
        phone: pharmacyStores.phone,
        addressLine: pharmacyStores.addressLine,
        city: pharmacyStores.city,
        state: pharmacyStores.state,
        pincode: pharmacyStores.pincode,
        rating: pharmacyStores.rating,
        ratingCount: pharmacyStores.ratingCount,
        etaMinutes: pharmacyStores.etaMinutes,
        deliveryFee: pharmacyStores.deliveryFee,
        openingTime: pharmacyStores.openingTime,
        closingTime: pharmacyStores.closingTime,
        isOpen: pharmacyStores.isOpen,
        inventoryCount: sql<number>`count(${storeInventory.id})::int`,
      })
      .from(pharmacyStores)
      .leftJoin(storeInventory, eq(storeInventory.storeId, pharmacyStores.id))
      .where(and(...conditions))
      .groupBy(pharmacyStores.id)
      .orderBy(pharmacyStores.etaMinutes);

    if (pincode && stores.length === 0) {
      stores = await db
        .select({
          id: pharmacyStores.id,
          name: pharmacyStores.name,
          slug: pharmacyStores.slug,
          phone: pharmacyStores.phone,
          addressLine: pharmacyStores.addressLine,
          city: pharmacyStores.city,
          state: pharmacyStores.state,
          pincode: pharmacyStores.pincode,
          rating: pharmacyStores.rating,
          ratingCount: pharmacyStores.ratingCount,
          etaMinutes: pharmacyStores.etaMinutes,
          deliveryFee: pharmacyStores.deliveryFee,
          openingTime: pharmacyStores.openingTime,
          closingTime: pharmacyStores.closingTime,
          isOpen: pharmacyStores.isOpen,
          inventoryCount: sql<number>`count(${storeInventory.id})::int`,
        })
        .from(pharmacyStores)
        .leftJoin(storeInventory, eq(storeInventory.storeId, pharmacyStores.id))
        .where(eq(pharmacyStores.status, "VERIFIED"))
        .groupBy(pharmacyStores.id)
        .orderBy(pharmacyStores.etaMinutes);
    }
    return ok(stores);
  });
}
