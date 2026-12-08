import { randomBytes } from "node:crypto";
import { asc } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { medicines } from "@/db/schema";
import { created, ok, route } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { CATEGORIES } from "@/lib/constants";

const medicineSchema = z.object({
  name: z.string().trim().min(2).max(160),
  saltComposition: z.string().trim().min(2).max(300),
  manufacturer: z.string().trim().min(2).max(160),
  category: z.enum(CATEGORIES),
  description: z.string().trim().min(5).max(500),
  dosageForm: z.string().trim().min(2).max(60),
  packSize: z.string().trim().min(1).max(80),
  mrp: z.number().positive().max(100000),
  prescriptionRequired: z.boolean().default(false),
});

export async function GET() {
  return route(async () => {
    await requireUser(["ROLE_ADMIN", "ROLE_PHARMACIST"]);
    const rows = await db.select().from(medicines).orderBy(asc(medicines.name));
    return ok(rows);
  });
}

export async function POST(request: Request) {
  return route(async () => {
    await requireUser(["ROLE_ADMIN"]);
    const body = medicineSchema.parse(await request.json());
    const baseSlug = body.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const [medicine] = await db
      .insert(medicines)
      .values({
        ...body,
        slug: `${baseSlug}-${randomBytes(2).toString("hex")}`,
        mrp: body.mrp.toFixed(2),
      })
      .returning();
    return created(medicine);
  });
}
