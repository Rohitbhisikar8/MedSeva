import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { ApiError, ok, route } from "@/lib/api";
import { createSession } from "@/lib/auth";
import { verifyPassword } from "@/lib/security";
import { ensureSeed } from "@/db/seed";

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

export async function POST(request: Request) {
  return route(async () => {
    await ensureSeed();
    const body = loginSchema.parse(await request.json());
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, body.email.toLowerCase()))
      .limit(1);
    if (!user || !(await verifyPassword(body.password, user.passwordHash))) {
      throw new ApiError(401, "Invalid email or password.");
    }
    if (!user.isActive)
      throw new ApiError(403, "This account has been disabled.");
    const token = await createSession(user);
    return ok({
      token,
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      role: user.role,
      isVerified: user.isVerified,
      isOnline: user.isOnline,
    });
  });
}
