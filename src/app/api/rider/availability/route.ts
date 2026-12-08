import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { ApiError, ok, route } from "@/lib/api";
import { requireUser } from "@/lib/auth";

const availabilitySchema = z.object({ isOnline: z.boolean() });

export async function GET() {
  return route(async () => {
    const user = await requireUser(["ROLE_RIDER"]);
    return ok({ isOnline: user.isOnline, isVerified: user.isVerified });
  });
}

export async function PATCH(request: Request) {
  return route(async () => {
    const user = await requireUser(["ROLE_RIDER"]);
    if (!user.isVerified)
      throw new ApiError(
        403,
        "Your rider profile is awaiting admin verification.",
      );
    const body = availabilitySchema.parse(await request.json());
    const [updated] = await db
      .update(users)
      .set({ isOnline: body.isOnline, updatedAt: new Date() })
      .where(eq(users.id, user.id))
      .returning({ isOnline: users.isOnline });
    return ok(updated);
  });
}
