import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { pharmacyStores } from "@/db/schema";
import { ApiError, ok, route } from "@/lib/api";
import { requireUser } from "@/lib/auth";

const profileSchema = z.object({
  name: z.string().trim().min(2).max(140).optional(),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/)
    .optional(),
  addressLine: z.string().trim().min(5).max(240).optional(),
  city: z.string().trim().min(2).max(80).optional(),
  state: z.string().trim().min(2).max(80).optional(),
  pincode: z
    .string()
    .trim()
    .regex(/^\d{6}$/)
    .optional(),
  openingTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .optional(),
  closingTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .optional(),
  etaMinutes: z.number().int().min(10).max(120).optional(),
  deliveryFee: z.number().min(0).max(200).optional(),
  isOpen: z.boolean().optional(),
});

export async function GET() {
  return route(async () => {
    const user = await requireUser(["ROLE_PHARMACIST"]);
    const [store] = await db
      .select()
      .from(pharmacyStores)
      .where(eq(pharmacyStores.ownerId, user.id))
      .limit(1);
    if (!store)
      throw new ApiError(404, "No pharmacy profile is linked to this account.");
    return ok(store);
  });
}

export async function PATCH(request: Request) {
  return route(async () => {
    const user = await requireUser(["ROLE_PHARMACIST"]);
    const body = profileSchema.parse(await request.json());
    const [store] = await db
      .update(pharmacyStores)
      .set({
        ...body,
        deliveryFee: body.deliveryFee?.toFixed(2),
        updatedAt: new Date(),
      })
      .where(eq(pharmacyStores.ownerId, user.id))
      .returning();
    if (!store)
      throw new ApiError(404, "No pharmacy profile is linked to this account.");
    return ok(store);
  });
}
