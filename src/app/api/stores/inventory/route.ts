import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { medicines, pharmacyStores, storeInventory } from "@/db/schema";
import { ApiError, created, ok, route } from "@/lib/api";
import { requireUser } from "@/lib/auth";

const inventorySchema = z.object({
  inventoryId: z.string().uuid().optional(),
  medicineId: z.string().uuid().optional(),
  stockQty: z.number().int().min(0).max(100000),
  price: z.number().positive().max(100000),
  prescriptionRequired: z.boolean().optional(),
});

async function getOwnedStore(userId: string) {
  const [store] = await db
    .select()
    .from(pharmacyStores)
    .where(eq(pharmacyStores.ownerId, userId))
    .limit(1);
  if (!store)
    throw new ApiError(
      404,
      "Create your pharmacy profile before adding inventory.",
    );
  return store;
}

export async function GET() {
  return route(async () => {
    const user = await requireUser(["ROLE_PHARMACIST"]);
    const store = await getOwnedStore(user.id);
    const inventory = await db
      .select({ inventory: storeInventory, medicine: medicines })
      .from(storeInventory)
      .innerJoin(medicines, eq(medicines.id, storeInventory.medicineId))
      .where(eq(storeInventory.storeId, store.id))
      .orderBy(medicines.name);
    return ok(inventory);
  });
}

export async function POST(request: Request) {
  return route(async () => {
    const user = await requireUser(["ROLE_PHARMACIST"]);
    const store = await getOwnedStore(user.id);
    const body = inventorySchema.parse(await request.json());
    if (!body.medicineId)
      throw new ApiError(400, "Select a medicine from the master catalog.");
    const [medicine] = await db
      .select({
        id: medicines.id,
        prescriptionRequired: medicines.prescriptionRequired,
      })
      .from(medicines)
      .where(
        and(eq(medicines.id, body.medicineId), eq(medicines.isActive, true)),
      )
      .limit(1);
    if (!medicine)
      throw new ApiError(404, "Medicine not found in the master catalog.");

    const [item] = await db
      .insert(storeInventory)
      .values({
        storeId: store.id,
        medicineId: medicine.id,
        stockQty: body.stockQty,
        price: body.price.toFixed(2),
        prescriptionRequired:
          body.prescriptionRequired ?? medicine.prescriptionRequired,
      })
      .onConflictDoUpdate({
        target: [storeInventory.storeId, storeInventory.medicineId],
        set: {
          stockQty: body.stockQty,
          price: body.price.toFixed(2),
          prescriptionRequired:
            body.prescriptionRequired ?? medicine.prescriptionRequired,
          updatedAt: new Date(),
        },
      })
      .returning();
    return created(item);
  });
}

export async function PATCH(request: Request) {
  return route(async () => {
    const user = await requireUser(["ROLE_PHARMACIST"]);
    const store = await getOwnedStore(user.id);
    const body = inventorySchema.parse(await request.json());
    if (!body.inventoryId)
      throw new ApiError(400, "Inventory item ID is required.");
    const [item] = await db
      .update(storeInventory)
      .set({
        stockQty: body.stockQty,
        price: body.price.toFixed(2),
        prescriptionRequired: body.prescriptionRequired,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(storeInventory.id, body.inventoryId),
          eq(storeInventory.storeId, store.id),
        ),
      )
      .returning();
    if (!item) throw new ApiError(404, "Inventory item not found.");
    return ok(item);
  });
}
