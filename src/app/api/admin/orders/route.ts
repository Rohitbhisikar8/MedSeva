import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  orderItems,
  orderStatusHistory,
  pharmacyOrders,
  pharmacyStores,
  storeInventory,
} from "@/db/schema";
import { ApiError, ok, route } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import {
  deductInventoryLine,
  restoreOrderInventory,
} from "@/server/order-actions";
import { getOrderDetails } from "@/server/orders";

const reassignSchema = z.object({
  orderId: z.string().uuid(),
  storeId: z.string().uuid(),
});

export async function PATCH(request: Request) {
  return route(async () => {
    const user = await requireUser(["ROLE_ADMIN"]);
    const body = reassignSchema.parse(await request.json());
    if (body.orderId === body.storeId)
      throw new ApiError(400, "Invalid reassignment request.");
    const order = await getOrderDetails(body.orderId);
    if (!order) throw new ApiError(404, "Order not found.");
    if (["DELIVERED", "CANCELLED"].includes(order.status)) {
      throw new ApiError(
        409,
        "Delivered or cancelled orders cannot be reassigned.",
      );
    }
    if (order.storeId === body.storeId)
      throw new ApiError(409, "Select a different pharmacy.");

    await db.transaction(async (tx) => {
      const [targetStore] = await tx
        .select()
        .from(pharmacyStores)
        .where(
          and(
            eq(pharmacyStores.id, body.storeId),
            eq(pharmacyStores.status, "VERIFIED"),
            eq(pharmacyStores.isOpen, true),
          ),
        )
        .limit(1);
      if (!targetStore)
        throw new ApiError(
          409,
          "The selected pharmacy is not accepting orders.",
        );

      const medicineIds = order.items.map((item) => item.medicineId);
      const targetInventory = await tx
        .select()
        .from(storeInventory)
        .where(
          and(
            eq(storeInventory.storeId, targetStore.id),
            inArray(storeInventory.medicineId, medicineIds),
          ),
        );
      const inventoryByMedicine = new Map(
        targetInventory.map((item) => [item.medicineId, item]),
      );
      if (
        order.items.some((item) => !inventoryByMedicine.has(item.medicineId))
      ) {
        throw new ApiError(
          409,
          "The selected pharmacy does not stock every item in this order.",
        );
      }

      if (!["REJECTED", "CANCELLED"].includes(order.status)) {
        await restoreOrderInventory(tx, order.id);
      }

      let subtotal = 0;
      for (const item of order.items) {
        const inventory = inventoryByMedicine.get(item.medicineId)!;
        if (!(await deductInventoryLine(tx, inventory.id, item.quantity))) {
          throw new ApiError(
            409,
            `${item.medicineName} is out of stock at the selected pharmacy.`,
          );
        }
        const unitPrice = Number(inventory.price);
        const lineTotal = Math.round(unitPrice * item.quantity * 100) / 100;
        subtotal += lineTotal;
        await tx
          .update(orderItems)
          .set({
            inventoryId: inventory.id,
            unitPrice: unitPrice.toFixed(2),
            lineTotal: lineTotal.toFixed(2),
          })
          .where(eq(orderItems.id, item.id));
      }

      const deliveryFee = subtotal >= 499 ? 0 : Number(targetStore.deliveryFee);
      await tx
        .update(pharmacyOrders)
        .set({
          storeId: targetStore.id,
          riderId: null,
          status: "PLACED",
          subtotal: subtotal.toFixed(2),
          deliveryFee: deliveryFee.toFixed(2),
          totalAmount: (subtotal + deliveryFee).toFixed(2),
          rejectionReason: null,
          acceptedAt: null,
          packedAt: null,
          pickedUpAt: null,
          deliveredAt: null,
          cancelledAt: null,
          updatedAt: new Date(),
        })
        .where(eq(pharmacyOrders.id, order.id));
      await tx.insert(orderStatusHistory).values({
        orderId: order.id,
        status: "PLACED",
        note: `Admin rerouted this order to ${targetStore.name}`,
        actorId: user.id,
      });
    });
    return ok(await getOrderDetails(order.id));
  });
}
