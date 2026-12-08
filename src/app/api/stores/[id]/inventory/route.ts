import { eq } from "drizzle-orm";
import { db } from "@/db";
import { medicines, storeInventory } from "@/db/schema";
import { ApiError, ok, route } from "@/lib/api";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return route(async () => {
    const { id } = await params;
    const rows = await db
      .select({
        inventoryId: storeInventory.id,
        stockQty: storeInventory.stockQty,
        price: storeInventory.price,
        prescriptionRequired: storeInventory.prescriptionRequired,
        medicine: medicines,
      })
      .from(storeInventory)
      .innerJoin(medicines, eq(medicines.id, storeInventory.medicineId))
      .where(eq(storeInventory.storeId, id))
      .orderBy(medicines.name);
    if (rows.length === 0)
      throw new ApiError(404, "No inventory found for this pharmacy.");
    return ok(rows);
  });
}
