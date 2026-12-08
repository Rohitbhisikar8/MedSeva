import { randomInt } from "node:crypto";
import { and, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { ensureSeed } from "@/db/seed";
import {
  medicines,
  orderItems,
  orderStatusHistory,
  pharmacyOrders,
  pharmacyStores,
  storeInventory,
} from "@/db/schema";
import { ApiError, created, ok, route } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { getOrderDetails, listOrdersFor } from "@/server/orders";

const placeOrderSchema = z.object({
  storeId: z.string().uuid(),
  items: z
    .array(
      z.object({
        inventoryId: z.string().uuid(),
        quantity: z.number().int().min(1).max(20),
      }),
    )
    .min(1)
    .max(50),
  delivery: z.object({
    name: z.string().trim().min(2).max(100),
    phone: z
      .string()
      .trim()
      .regex(/^[6-9]\d{9}$/),
    addressLine: z.string().trim().min(8).max(300),
    city: z.string().trim().min(2).max(80),
    state: z.string().trim().min(2).max(80),
    pincode: z
      .string()
      .trim()
      .regex(/^\d{6}$/),
  }),
  prescriptionUrl: z.string().trim().max(3_000_000).optional().nullable(),
  customerNote: z.string().trim().max(500).optional().nullable(),
  paymentMethod: z.enum(["COD", "UPI_ON_DELIVERY"]).default("COD"),
});

function makeOrderCode() {
  return `MED-${randomInt(100000, 1_000_000)}`;
}

export async function GET(request: Request) {
  return route(async () => {
    const user = await requireUser();
    const status = new URL(request.url).searchParams.get("status");
    return ok(await listOrdersFor(user, status));
  });
}

export async function POST(request: Request) {
  return route(async () => {
    await ensureSeed();
    const user = await requireUser(["ROLE_CUSTOMER"]);
    const body = placeOrderSchema.parse(await request.json());
    const uniqueInventoryIds = [
      ...new Set(body.items.map((item) => item.inventoryId)),
    ];
    if (uniqueInventoryIds.length !== body.items.length) {
      throw new ApiError(
        400,
        "Duplicate cart lines are not allowed. Update quantities instead.",
      );
    }

    const order = await db.transaction(async (tx) => {
      const [store] = await tx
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
      if (!store)
        throw new ApiError(
          409,
          "This pharmacy is not accepting orders right now.",
        );

      const offers = await tx
        .select({ inventory: storeInventory, medicine: medicines })
        .from(storeInventory)
        .innerJoin(medicines, eq(medicines.id, storeInventory.medicineId))
        .where(
          and(
            eq(storeInventory.storeId, body.storeId),
            inArray(storeInventory.id, uniqueInventoryIds),
            eq(medicines.isActive, true),
          ),
        );

      if (offers.length !== uniqueInventoryIds.length) {
        throw new ApiError(
          409,
          "One or more items are no longer available at this pharmacy.",
        );
      }

      const offerMap = new Map(
        offers.map((offer) => [offer.inventory.id, offer]),
      );
      const calculatedItems = body.items.map((item) => {
        const offer = offerMap.get(item.inventoryId)!;
        if (offer.inventory.stockQty < item.quantity) {
          throw new ApiError(
            409,
            `${offer.medicine.name} has only ${offer.inventory.stockQty} unit(s) left.`,
          );
        }
        const unitPrice = Number(offer.inventory.price);
        return {
          ...item,
          medicineId: offer.medicine.id,
          medicineName: offer.medicine.name,
          unitPrice,
          lineTotal: Math.round(unitPrice * item.quantity * 100) / 100,
          prescriptionRequired:
            offer.inventory.prescriptionRequired ||
            offer.medicine.prescriptionRequired,
        };
      });

      if (
        calculatedItems.some((item) => item.prescriptionRequired) &&
        !body.prescriptionUrl
      ) {
        throw new ApiError(
          400,
          "A valid prescription is required for one or more medicines in your cart.",
        );
      }

      const subtotal =
        Math.round(
          calculatedItems.reduce((sum, item) => sum + item.lineTotal, 0) * 100,
        ) / 100;
      const deliveryFee = subtotal >= 499 ? 0 : Number(store.deliveryFee);
      const totalAmount = Math.round((subtotal + deliveryFee) * 100) / 100;

      // Deduct with a stock predicate so concurrent checkouts cannot oversell.
      for (const item of calculatedItems) {
        const updated = await tx
          .update(storeInventory)
          .set({
            stockQty: sql`${storeInventory.stockQty} - ${item.quantity}`,
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(storeInventory.id, item.inventoryId),
              sql`${storeInventory.stockQty} >= ${item.quantity}`,
            ),
          )
          .returning({ id: storeInventory.id });
        if (updated.length === 0) {
          throw new ApiError(
            409,
            `${item.medicineName} just went out of stock. Please update your cart.`,
          );
        }
      }

      let orderCode = makeOrderCode();
      for (let attempt = 0; attempt < 5; attempt += 1) {
        const [existing] = await tx
          .select({ id: pharmacyOrders.id })
          .from(pharmacyOrders)
          .where(eq(pharmacyOrders.orderCode, orderCode))
          .limit(1);
        if (!existing) break;
        orderCode = makeOrderCode();
      }

      const [inserted] = await tx
        .insert(pharmacyOrders)
        .values({
          orderCode,
          customerId: user.id,
          storeId: store.id,
          status: "PLACED",
          subtotal: subtotal.toFixed(2),
          deliveryFee: deliveryFee.toFixed(2),
          totalAmount: totalAmount.toFixed(2),
          paymentMethod: body.paymentMethod,
          paymentStatus: "PENDING",
          prescriptionUrl: body.prescriptionUrl || null,
          prescriptionVerified: false,
          deliveryName: body.delivery.name,
          deliveryPhone: body.delivery.phone,
          deliveryAddressLine: body.delivery.addressLine,
          deliveryCity: body.delivery.city,
          deliveryState: body.delivery.state,
          deliveryPincode: body.delivery.pincode,
          customerNote: body.customerNote || null,
        })
        .returning();

      await tx.insert(orderItems).values(
        calculatedItems.map((item) => ({
          orderId: inserted.id,
          medicineId: item.medicineId,
          inventoryId: item.inventoryId,
          medicineName: item.medicineName,
          quantity: item.quantity,
          unitPrice: item.unitPrice.toFixed(2),
          lineTotal: item.lineTotal.toFixed(2),
          prescriptionRequired: item.prescriptionRequired,
        })),
      );
      await tx.insert(orderStatusHistory).values({
        orderId: inserted.id,
        status: "PLACED",
        note: `Order sent to ${store.name}`,
        actorId: user.id,
      });
      return inserted;
    });

    return created(await getOrderDetails(order.id));
  });
}
