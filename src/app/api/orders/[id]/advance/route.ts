import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { orderStatusHistory, pharmacyOrders } from "@/db/schema";
import { ApiError, ok, route } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { getOrderDetails } from "@/server/orders";
import { restoreOrderInventory } from "@/server/order-actions";

const advanceSchema = z.object({
  action: z.enum([
    "VERIFY_PRESCRIPTION",
    "ACCEPT",
    "REJECT",
    "PACK",
    "PICKUP",
    "DELIVER",
    "CANCEL",
  ]),
  reason: z.string().trim().max(300).optional(),
});

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return route(async () => {
    const user = await requireUser();
    const { id } = await params;
    const order = await getOrderDetails(id);
    if (!order) throw new ApiError(404, "Order not found.");
    const allowed =
      user.role === "ROLE_ADMIN" ||
      (user.role === "ROLE_CUSTOMER" && order.customerId === user.id) ||
      (user.role === "ROLE_PHARMACIST" && order.store.ownerId === user.id) ||
      (user.role === "ROLE_RIDER" && order.riderId === user.id);
    if (!allowed) throw new ApiError(403, "You cannot view this order.");
    return ok(order);
  });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return route(async () => {
    const user = await requireUser();
    const { id } = await params;
    const body = advanceSchema.parse(await request.json());
    const order = await getOrderDetails(id);
    if (!order) throw new ApiError(404, "Order not found.");

    const isStoreOwner =
      user.role === "ROLE_PHARMACIST" && order.store.ownerId === user.id;
    const isAdmin = user.role === "ROLE_ADMIN";
    const isAssignedRider =
      user.role === "ROLE_RIDER" && order.riderId === user.id;
    const isCustomer =
      user.role === "ROLE_CUSTOMER" && order.customerId === user.id;
    const now = new Date();
    let nextStatus = order.status;
    let note = "";
    const updates: Partial<typeof pharmacyOrders.$inferInsert> = {
      updatedAt: now,
    };

    switch (body.action) {
      case "VERIFY_PRESCRIPTION":
        if (!isStoreOwner && !isAdmin)
          throw new ApiError(
            403,
            "Only the pharmacy can verify prescriptions.",
          );
        if (!order.prescriptionUrl)
          throw new ApiError(
            409,
            "No prescription was attached to this order.",
          );
        updates.prescriptionVerified = true;
        note = "Prescription reviewed and verified by pharmacist";
        break;
      case "ACCEPT":
        if (!isStoreOwner && !isAdmin)
          throw new ApiError(403, "Only the pharmacy can accept this order.");
        if (order.status !== "PLACED")
          throw new ApiError(409, "Only newly placed orders can be accepted.");
        if (
          order.items.some((item) => item.prescriptionRequired) &&
          !order.prescriptionVerified
        ) {
          throw new ApiError(
            409,
            "Verify the uploaded prescription before accepting this order.",
          );
        }
        nextStatus = "ACCEPTED";
        updates.acceptedAt = now;
        note = "Pharmacy accepted the order";
        break;
      case "REJECT":
        if (!isStoreOwner && !isAdmin)
          throw new ApiError(403, "Only the pharmacy can reject this order.");
        if (!["PLACED", "ACCEPTED"].includes(order.status)) {
          throw new ApiError(
            409,
            "This order can no longer be rejected by the pharmacy.",
          );
        }
        nextStatus = "REJECTED";
        updates.rejectionReason =
          body.reason || "Items unavailable at the pharmacy";
        note = updates.rejectionReason;
        break;
      case "PACK":
        if (!isStoreOwner && !isAdmin)
          throw new ApiError(403, "Only the pharmacy can pack this order.");
        if (order.status !== "ACCEPTED")
          throw new ApiError(409, "Accept the order before marking it packed.");
        nextStatus = "PACKED";
        updates.packedAt = now;
        note = "Order packed and ready for rider pickup";
        break;
      case "PICKUP":
        if (!isAssignedRider && !isAdmin)
          throw new ApiError(
            403,
            "Only the assigned rider can pick up this order.",
          );
        if (order.status !== "PACKED")
          throw new ApiError(
            409,
            "The pharmacy has not marked this order ready.",
          );
        if (!order.riderId)
          throw new ApiError(409, "Assign a delivery rider first.");
        nextStatus = "OUT_FOR_DELIVERY";
        updates.pickedUpAt = now;
        note = "Rider picked up the order";
        break;
      case "DELIVER":
        if (!isAssignedRider && !isAdmin)
          throw new ApiError(
            403,
            "Only the assigned rider can complete delivery.",
          );
        if (order.status !== "OUT_FOR_DELIVERY")
          throw new ApiError(
            409,
            "Pick up the order before completing delivery.",
          );
        nextStatus = "DELIVERED";
        updates.deliveredAt = now;
        updates.paymentStatus = "PAID";
        note = "Order delivered successfully";
        break;
      case "CANCEL":
        if (!isCustomer && !isAdmin)
          throw new ApiError(
            403,
            "Only the customer or admin can cancel this order.",
          );
        if (order.status !== "PLACED")
          throw new ApiError(
            409,
            "This order is already being prepared and cannot be cancelled.",
          );
        nextStatus = "CANCELLED";
        updates.cancelledAt = now;
        updates.rejectionReason = body.reason || "Cancelled by customer";
        note = updates.rejectionReason;
        break;
    }

    await db.transaction(async (tx) => {
      if (nextStatus === "REJECTED" || nextStatus === "CANCELLED") {
        await restoreOrderInventory(tx, order.id);
      }
      await tx
        .update(pharmacyOrders)
        .set({ ...updates, status: nextStatus })
        .where(eq(pharmacyOrders.id, order.id));
      await tx.insert(orderStatusHistory).values({
        orderId: order.id,
        status: nextStatus,
        note,
        actorId: user.id,
      });
    });

    return ok(await getOrderDetails(order.id));
  });
}
