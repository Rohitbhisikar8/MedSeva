import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { orderStatusHistory, pharmacyOrders, users } from "@/db/schema";
import { ApiError, ok, route } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { getOrderDetails } from "@/server/orders";

const assignmentSchema = z.object({ riderId: z.string().uuid().optional() });

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return route(async () => {
    const user = await requireUser(["ROLE_ADMIN", "ROLE_PHARMACIST"]);
    const { id } = await params;
    const body = assignmentSchema.parse(await request.json());
    const order = await getOrderDetails(id);
    if (!order) throw new ApiError(404, "Order not found.");
    if (user.role === "ROLE_PHARMACIST" && order.store.ownerId !== user.id) {
      throw new ApiError(403, "This order belongs to another pharmacy.");
    }
    if (!["ACCEPTED", "PACKED"].includes(order.status)) {
      throw new ApiError(
        409,
        "A rider can be assigned after acceptance and before pickup.",
      );
    }

    const riderConditions = [
      eq(users.role, "ROLE_RIDER"),
      eq(users.isVerified, true),
      eq(users.isActive, true),
    ];
    if (body.riderId) riderConditions.push(eq(users.id, body.riderId));
    else riderConditions.push(eq(users.isOnline, true));

    const [rider] = await db
      .select({ id: users.id, fullName: users.fullName })
      .from(users)
      .where(and(...riderConditions))
      .limit(1);
    if (!rider) {
      throw new ApiError(
        409,
        body.riderId
          ? "This rider is not verified or active."
          : "No verified rider is online right now.",
      );
    }

    await db.transaction(async (tx) => {
      await tx
        .update(pharmacyOrders)
        .set({ riderId: rider.id, updatedAt: new Date() })
        .where(eq(pharmacyOrders.id, order.id));
      await tx.insert(orderStatusHistory).values({
        orderId: order.id,
        status: order.status,
        note: `${rider.fullName} assigned for delivery`,
        actorId: user.id,
      });
    });
    return ok(await getOrderDetails(order.id));
  });
}
