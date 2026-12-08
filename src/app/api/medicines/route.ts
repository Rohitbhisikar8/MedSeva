import { and, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { ensureSeed } from "@/db/seed";
import { medicines, pharmacyStores, storeInventory } from "@/db/schema";
import { ok, route } from "@/lib/api";

export async function GET(request: Request) {
  return route(async () => {
    await ensureSeed();
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim();
    const category = searchParams.get("category")?.trim();
    const storeId = searchParams.get("storeId")?.trim();
    const pincode = searchParams.get("pincode")?.trim();

    const conditions = [
      eq(medicines.isActive, true),
      eq(pharmacyStores.status, "VERIFIED"),
      eq(pharmacyStores.isOpen, true),
    ];
    if (q) {
      conditions.push(
        or(
          ilike(medicines.name, `%${q}%`),
          ilike(medicines.saltComposition, `%${q}%`),
          ilike(medicines.manufacturer, `%${q}%`),
          ilike(medicines.category, `%${q}%`),
        )!,
      );
    }
    if (category && category !== "All")
      conditions.push(eq(medicines.category, category));
    if (storeId) conditions.push(eq(storeInventory.storeId, storeId));
    if (pincode) conditions.push(eq(pharmacyStores.pincode, pincode));

    const rows = await db
      .select({
        medicine: medicines,
        inventoryId: storeInventory.id,
        stockQty: storeInventory.stockQty,
        price: storeInventory.price,
        inventoryPrescriptionRequired: storeInventory.prescriptionRequired,
        storeId: pharmacyStores.id,
        storeName: pharmacyStores.name,
        storePincode: pharmacyStores.pincode,
        storeRating: pharmacyStores.rating,
        etaMinutes: pharmacyStores.etaMinutes,
        deliveryFee: pharmacyStores.deliveryFee,
      })
      .from(medicines)
      .innerJoin(storeInventory, eq(storeInventory.medicineId, medicines.id))
      .innerJoin(pharmacyStores, eq(pharmacyStores.id, storeInventory.storeId))
      .where(and(...conditions))
      .orderBy(sql`${medicines.createdAt} desc`)
      .limit(500);

    const grouped = new Map<
      string,
      {
        id: string;
        name: string;
        slug: string;
        saltComposition: string;
        manufacturer: string;
        category: string;
        description: string;
        dosageForm: string;
        packSize: string;
        imageUrl: string | null;
        mrp: string;
        prescriptionRequired: boolean;
        offers: unknown[];
      }
    >();

    for (const row of rows) {
      let product = grouped.get(row.medicine.id);
      if (!product) {
        product = {
          id: row.medicine.id,
          name: row.medicine.name,
          slug: row.medicine.slug,
          saltComposition: row.medicine.saltComposition,
          manufacturer: row.medicine.manufacturer,
          category: row.medicine.category,
          description: row.medicine.description,
          dosageForm: row.medicine.dosageForm,
          packSize: row.medicine.packSize,
          imageUrl: row.medicine.imageUrl,
          mrp: row.medicine.mrp,
          prescriptionRequired: row.medicine.prescriptionRequired,
          offers: [],
        };
        grouped.set(row.medicine.id, product);
      }
      product.offers.push({
        inventoryId: row.inventoryId,
        stockQty: row.stockQty,
        price: row.price,
        prescriptionRequired:
          row.inventoryPrescriptionRequired ||
          row.medicine.prescriptionRequired,
        storeId: row.storeId,
        storeName: row.storeName,
        storePincode: row.storePincode,
        storeRating: row.storeRating,
        etaMinutes: row.etaMinutes,
        deliveryFee: row.deliveryFee,
      });
    }

    const products = [...grouped.values()].map((product) => ({
      ...product,
      offers: product.offers.sort((a, b) => {
        const first = a as { stockQty: number; price: string };
        const second = b as { stockQty: number; price: string };
        if (first.stockQty > 0 !== second.stockQty > 0)
          return first.stockQty > 0 ? -1 : 1;
        return Number(first.price) - Number(second.price);
      }),
    }));
    return ok(products);
  });
}
