import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { pharmacyStores, users } from "@/db/schema";
import { created, route, ApiError } from "@/lib/api";
import { createSession } from "@/lib/auth";
import { hashPassword } from "@/lib/security";
import { ensureSeed } from "@/db/seed";

const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(160),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number."),
  password: z.string().min(8).max(72),
  role: z
    .enum(["ROLE_CUSTOMER", "ROLE_PHARMACIST", "ROLE_RIDER"])
    .default("ROLE_CUSTOMER"),
  storeName: z.string().trim().max(140).optional(),
  licenseNumber: z.string().trim().max(80).optional(),
  addressLine: z.string().trim().max(240).optional(),
  city: z.string().trim().max(80).optional(),
  state: z.string().trim().max(80).optional(),
  pincode: z
    .string()
    .trim()
    .regex(/^\d{6}$/)
    .optional(),
});

export async function POST(request: Request) {
  return route(async () => {
    await ensureSeed();
    const body = registerSchema.parse(await request.json());
    const email = body.email.toLowerCase();
    const [existing] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);
    if (existing)
      throw new ApiError(409, "An account with this email already exists.");

    if (body.role === "ROLE_PHARMACIST") {
      if (
        !body.storeName ||
        !body.licenseNumber ||
        !body.addressLine ||
        !body.pincode
      ) {
        throw new ApiError(
          400,
          "Store name, license number, address and pincode are required.",
        );
      }
    }

    const passwordHash = await hashPassword(body.password);
    const [user] = await db
      .insert(users)
      .values({
        fullName: body.fullName,
        email,
        phone: body.phone,
        passwordHash,
        role: body.role,
        isVerified: body.role === "ROLE_CUSTOMER",
      })
      .returning();

    if (body.role === "ROLE_PHARMACIST") {
      await db.insert(pharmacyStores).values({
        ownerId: user.id,
        name: body.storeName!,
        slug: `${body
          .storeName!.toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "")}-${user.id.slice(0, 6)}`,
        licenseNumber: body.licenseNumber!,
        phone: body.phone,
        email,
        addressLine: body.addressLine!,
        city: body.city || "Bengaluru",
        state: body.state || "Karnataka",
        pincode: body.pincode!,
        status: "PENDING",
      });
    }

    const token = await createSession(user);
    return created({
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
