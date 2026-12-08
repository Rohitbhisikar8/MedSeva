import { ApiError, ok, route } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { getOrderDetails } from "@/server/orders";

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
