import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { pharmacyStores, users } from "@/db/schema";
import { ApiError, ok, route } from "@/lib/api";
import { requireUser } from "@/lib/auth";

const verificationSchema = z.object({
  kind: z.enum(["STORE", "RIDER"]),
  id: z.string().uuid(),
  status: z.enum(["VERIFIED", "REJECTED"]),
});

export async function GET() {
  return route(async () => {
    await requireUser(["ROLE_ADMIN"]);
    const [stores, riders] = await Promise.all([
      db
        .select({
          store: pharmacyStores,
          owner: {
            fullName: users.fullName,
            email: users.email,
            phone: users.phone,
          },
        })
        .from(pharmacyStores)
        .innerJoin(users, eq(users.id, pharmacyStores.ownerId))
        .orderBy(desc(pharmacyStores.createdAt)),
      db
        .select({
          id: users.id,
          fullName: users.fullName,
          email: users.email,
          phone: users.phone,
          isVerified: users.isVerified,
          isOnline: users.isOnline,
          createdAt: users.createdAt,
        })
        .from(users)
        .where(eq(users.role, "ROLE_RIDER"))
        .orderBy(desc(users.createdAt)),
    ]);
    return ok({ stores, riders });
  });
}

export async function PATCH(request: Request) {
  return route(async () => {
    await requireUser(["ROLE_ADMIN"]);
    const body = verificationSchema.parse(await request.json());
    if (body.kind === "STORE") {
      const [store] = await db
        .update(pharmacyStores)
        .set({ status: body.status, updatedAt: new Date() })
        .where(eq(pharmacyStores.id, body.id))
        .returning();
      if (!store) throw new ApiError(404, "Pharmacy not found.");
      if (body.status === "VERIFIED") {
        await db
          .update(users)
          .set({ isVerified: true })
          .where(eq(users.id, store.ownerId));
      }
      return ok(store);
    }

    const [rider] = await db
      .update(users)
      .set({
        isVerified: body.status === "VERIFIED",
        isOnline: body.status === "VERIFIED" ? undefined : false,
        updatedAt: new Date(),
      })
      .where(eq(users.id, body.id))
      .returning({
        id: users.id,
        fullName: users.fullName,
        isVerified: users.isVerified,
      });
    if (!rider) throw new ApiError(404, "Rider not found.");
    return ok(rider);
  });
}
