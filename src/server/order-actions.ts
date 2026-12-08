import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { orderItems, storeInventory } from "@/db/schema";

export async function restoreOrderInventory(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  orderId: string,
) {
  const items = await tx
    .select({
      inventoryId: orderItems.inventoryId,
      medicineId: orderItems.medicineId,
      quantity: orderItems.quantity,
    })
    .from(orderItems)
    .where(eq(orderItems.orderId, orderId));

  for (const item of items) {
    if (item.inventoryId) {
      await tx
        .update(storeInventory)
        .set({
          stockQty: sql`${storeInventory.stockQty} + ${item.quantity}`,
          updatedAt: new Date(),
        })
        .where(eq(storeInventory.id, item.inventoryId));
    }
  }
}

export async function deductInventoryLine(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  inventoryId: string,
  quantity: number,
) {
  const [updated] = await tx
    .update(storeInventory)
    .set({
      stockQty: sql`${storeInventory.stockQty} - ${quantity}`,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(storeInventory.id, inventoryId),
        sql`${storeInventory.stockQty} >= ${quantity}`,
      ),
    )
    .returning({ id: storeInventory.id });
  return Boolean(updated);
}
