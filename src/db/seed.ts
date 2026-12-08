import { sql } from "drizzle-orm";
import { db } from "@/db";
import { medicines, pharmacyStores, storeInventory, users } from "@/db/schema";
import { CATEGORIES } from "@/lib/constants";
import { hashPassword } from "@/lib/security";

const globalForSeed = globalThis as typeof globalThis & {
  __medSevaSeedPromise?: Promise<void>;
};

const medicineSeed = [
  [
    "Dolo 650 Tablet",
    "Paracetamol 650mg",
    "Micro Labs",
    "Medicines & Pharmacy",
    "Fever and mild pain relief",
    "Tablet",
    "15 tablets",
    32,
    false,
  ],
  [
    "Azithral 500 Tablet",
    "Azithromycin 500mg",
    "Alembic",
    "Medicines & Pharmacy",
    "Antibiotic for bacterial infections",
    "Tablet",
    "5 tablets",
    118,
    true,
  ],
  [
    "Augmentin 625 Duo",
    "Amoxicillin 500mg + Clavulanic Acid 125mg",
    "GSK",
    "Medicines & Pharmacy",
    "Broad-spectrum prescription antibiotic",
    "Tablet",
    "10 tablets",
    212,
    true,
  ],
  [
    "Cetzine Tablet",
    "Cetirizine 10mg",
    "Sun Pharma",
    "Medicines & Pharmacy",
    "Allergy and cold symptom relief",
    "Tablet",
    "10 tablets",
    24,
    false,
  ],
  [
    "Pan 40 Tablet",
    "Pantoprazole 40mg",
    "Alkem",
    "Medicines & Pharmacy",
    "Acidity and reflux management",
    "Tablet",
    "15 tablets",
    156,
    false,
  ],
  [
    "Glycomet 500 Tablet",
    "Metformin 500mg",
    "USV",
    "Medicines & Pharmacy",
    "Type 2 diabetes management",
    "Tablet",
    "20 tablets",
    48,
    true,
  ],
  [
    "Amlong 5 Tablet",
    "Amlodipine 5mg",
    "Micro Labs",
    "Medicines & Pharmacy",
    "Blood pressure management",
    "Tablet",
    "15 tablets",
    62,
    true,
  ],
  [
    "Electral ORS Powder",
    "Sodium Chloride + Potassium Chloride + Dextrose",
    "FDC",
    "Medicines & Pharmacy",
    "Oral rehydration salts",
    "Powder",
    "5 sachets",
    105,
    false,
  ],
  [
    "D-Rise 60K Capsule",
    "Vitamin D3 60,000 IU",
    "USV",
    "Medicines & Pharmacy",
    "Weekly vitamin D supplement",
    "Capsule",
    "4 capsules",
    125,
    false,
  ],
  [
    "Supradyn Daily Multivitamin",
    "Multivitamins + Minerals",
    "Bayer",
    "Medicines & Pharmacy",
    "Daily immunity and nutrition support",
    "Tablet",
    "15 tablets",
    58,
    false,
  ],

  [
    "Babyhug Comfy Diapers M",
    "Ultra-soft breathable diaper",
    "Babyhug",
    "Kids & Baby Care",
    "Up to 12 hours of dryness",
    "Diaper",
    "44 diapers",
    699,
    false,
  ],
  [
    "Sebamed Baby Wash",
    "Gentle cleansing milk",
    "Sebamed",
    "Kids & Baby Care",
    "pH 5.5 head-to-toe wash",
    "Liquid",
    "200 ml",
    449,
    false,
  ],
  [
    "Himalaya Baby Lotion",
    "Olive oil + Aloe vera",
    "Himalaya",
    "Kids & Baby Care",
    "Everyday baby moisturisation",
    "Lotion",
    "200 ml",
    185,
    false,
  ],
  [
    "Dentiste Kids Toothpaste",
    "Fluoride + Calcium",
    "Dentiste",
    "Kids & Baby Care",
    "Mild fruit-flavour toothpaste",
    "Paste",
    "100 g",
    95,
    false,
  ],
  [
    "PediaSure Vanilla",
    "Balanced nutrition + DHA",
    "Abbott",
    "Kids & Baby Care",
    "Health drink for growing children",
    "Powder",
    "400 g",
    425,
    false,
  ],
  [
    "Cetaphil Baby Shampoo",
    "Organic calendula + Aloe vera",
    "Cetaphil",
    "Kids & Baby Care",
    "Tear-free gentle baby shampoo",
    "Liquid",
    "400 ml",
    599,
    false,
  ],
  [
    "Mamaearth Baby Wipes",
    "Water-based gentle wipes",
    "Mamaearth",
    "Kids & Baby Care",
    "Unscented biodegradable wipes",
    "Wipes",
    "72 wipes",
    199,
    false,
  ],

  [
    "Whisper Ultra Clean XL",
    "Super-absorbent sanitary pads",
    "Whisper",
    "Women's Health & Wellness",
    "Odour-control overnight protection",
    "Pads",
    "15 pads",
    135,
    false,
  ],
  [
    "Stayfree Secure Cotton",
    "100% cottony-soft cover",
    "Stayfree",
    "Women's Health & Wellness",
    "Rash-free period protection",
    "Pads",
    "12 pads",
    99,
    false,
  ],
  [
    "Sirona Menstrual Cup",
    "Medical-grade silicone",
    "Sirona",
    "Women's Health & Wellness",
    "Reusable period care, size M",
    "Cup",
    "1 unit",
    349,
    false,
  ],
  [
    "Shelcal 500 Tablet",
    "Calcium 500mg + Vitamin D3 250 IU",
    "Torrent",
    "Women's Health & Wellness",
    "Bone and calcium support",
    "Tablet",
    "15 tablets",
    112,
    false,
  ],
  [
    "Himalaya Shatavari",
    "Shatavari root extract 250mg",
    "Himalaya",
    "Women's Health & Wellness",
    "Women's wellness supplement",
    "Tablet",
    "60 tablets",
    175,
    false,
  ],
  [
    "Pregnacare Plus",
    "DHA + 19 vitamins and minerals",
    "Vitabiotics",
    "Women's Health & Wellness",
    "Nutrition during pregnancy",
    "Tablet",
    "28 + 28 tablets",
    899,
    false,
  ],
  [
    "V Wash Plus Intimate Wash",
    "Lactic acid + Tea tree oil",
    "Glenmark",
    "Women's Health & Wellness",
    "pH-balanced intimate hygiene",
    "Liquid",
    "100 ml",
    225,
    false,
  ],

  [
    "Cetaphil Gentle Skin Cleanser",
    "Glycerin + Niacinamide",
    "Cetaphil",
    "Cosmetics & Skincare",
    "Daily cleanser for sensitive skin",
    "Liquid",
    "125 ml",
    339,
    false,
  ],
  [
    "Minimalist 10% Niacinamide",
    "Niacinamide 10% + Zinc 1%",
    "Minimalist",
    "Cosmetics & Skincare",
    "Oil-control and pore care serum",
    "Serum",
    "30 ml",
    599,
    false,
  ],
  [
    "Neutrogena Ultra Sheer SPF 50",
    "Helioplex broad spectrum sunscreen",
    "Neutrogena",
    "Cosmetics & Skincare",
    "Lightweight non-greasy sun protection",
    "Lotion",
    "50 g",
    549,
    false,
  ],
  [
    "Derma Co 1% Salicylic Gel",
    "Salicylic Acid 1% + Niacinamide",
    "The Derma Co",
    "Cosmetics & Skincare",
    "Foaming cleanser for acne-prone skin",
    "Gel",
    "100 ml",
    399,
    false,
  ],
  [
    "Nivea Soft Moisturising Cream",
    "Vitamin E + Jojoba oil",
    "Nivea",
    "Cosmetics & Skincare",
    "Light moisturising cream",
    "Cream",
    "100 ml",
    220,
    false,
  ],
  [
    "Maybelline Fit Me Foundation",
    "Matte and poreless foundation",
    "Maybelline",
    "Cosmetics & Skincare",
    "Natural-finish liquid foundation",
    "Liquid",
    "30 ml",
    499,
    false,
  ],
  [
    "Plum Green Tea Toner",
    "Green tea + Glycolic acid",
    "Plum",
    "Cosmetics & Skincare",
    "Oil-control facial toner",
    "Toner",
    "200 ml",
    410,
    false,
  ],
] as const;

async function seedDatabase() {
  await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(740021)`);
    const existing = await tx.select({ id: users.id }).from(users).limit(1);
    if (existing.length > 0) return;

    const passwordHash = await hashPassword("password123");
    const insertedUsers = await tx
      .insert(users)
      .values([
        {
          fullName: "Med Seva Admin",
          email: "admin@medseva.in",
          phone: "9000000001",
          passwordHash,
          role: "ROLE_ADMIN",
          isVerified: true,
        },
        {
          fullName: "Aarav Sharma",
          email: "customer@medseva.in",
          phone: "9000000002",
          passwordHash,
          role: "ROLE_CUSTOMER",
          isVerified: true,
        },
        {
          fullName: "Ravi Menon",
          email: "pharmacist@medseva.in",
          phone: "9000000003",
          passwordHash,
          role: "ROLE_PHARMACIST",
          isVerified: true,
        },
        {
          fullName: "Priya Nair",
          email: "apollo@medseva.in",
          phone: "9000000004",
          passwordHash,
          role: "ROLE_PHARMACIST",
          isVerified: true,
        },
        {
          fullName: "Suresh Kumar",
          email: "srisai@medseva.in",
          phone: "9000000005",
          passwordHash,
          role: "ROLE_PHARMACIST",
          isVerified: true,
        },
        {
          fullName: "New Pharmacy Owner",
          email: "pending@medseva.in",
          phone: "9000000006",
          passwordHash,
          role: "ROLE_PHARMACIST",
          isVerified: false,
        },
        {
          fullName: "Vikram Rider",
          email: "rider@medseva.in",
          phone: "9000000007",
          passwordHash,
          role: "ROLE_RIDER",
          isVerified: true,
          isOnline: true,
        },
        {
          fullName: "Arjun Rider",
          email: "rider2@medseva.in",
          phone: "9000000008",
          passwordHash,
          role: "ROLE_RIDER",
          isVerified: true,
          isOnline: false,
        },
      ])
      .returning();

    const byEmail = new Map(insertedUsers.map((user) => [user.email, user.id]));
    const insertedStores = await tx
      .insert(pharmacyStores)
      .values([
        {
          ownerId: byEmail.get("pharmacist@medseva.in")!,
          name: "Wellness Forever HSR",
          slug: "wellness-forever-hsr",
          licenseNumber: "KA-HSR-2024-001",
          phone: "9000000101",
          email: "hsr@wellnessforever.in",
          addressLine: "24, 27th Main, Sector 1",
          city: "Bengaluru",
          state: "Karnataka",
          pincode: "560102",
          latitude: "12.9116000",
          longitude: "77.6389000",
          status: "VERIFIED",
          rating: "4.8",
          ratingCount: 428,
          etaMinutes: 28,
          deliveryFee: "25.00",
        },
        {
          ownerId: byEmail.get("apollo@medseva.in")!,
          name: "Apollo Pharmacy Indiranagar",
          slug: "apollo-pharmacy-indiranagar",
          licenseNumber: "KA-IND-2024-002",
          phone: "9000000102",
          email: "indiranagar@apollopharmacy.in",
          addressLine: "100 Feet Road, HAL 2nd Stage",
          city: "Bengaluru",
          state: "Karnataka",
          pincode: "560038",
          latitude: "12.9719000",
          longitude: "77.6412000",
          status: "VERIFIED",
          rating: "4.7",
          ratingCount: 612,
          etaMinutes: 35,
          deliveryFee: "29.00",
        },
        {
          ownerId: byEmail.get("srisai@medseva.in")!,
          name: "Sri Sai Medicals Koramangala",
          slug: "sri-sai-medicals-koramangala",
          licenseNumber: "KA-KOR-2024-003",
          phone: "9000000103",
          email: "care@srisa medicals.in".replace(" ", ""),
          addressLine: "80 Feet Road, 4th Block",
          city: "Bengaluru",
          state: "Karnataka",
          pincode: "560034",
          latitude: "12.9352000",
          longitude: "77.6245000",
          status: "VERIFIED",
          rating: "4.6",
          ratingCount: 239,
          etaMinutes: 42,
          deliveryFee: "20.00",
        },
        {
          ownerId: byEmail.get("pending@medseva.in")!,
          name: "Green Cross JP Nagar",
          slug: "green-cross-jp-nagar",
          licenseNumber: "KA-JPN-2024-004",
          phone: "9000000104",
          email: "care@greencross.in",
          addressLine: "15th Cross, 3rd Phase",
          city: "Bengaluru",
          state: "Karnataka",
          pincode: "560078",
          latitude: "12.9063000",
          longitude: "77.5857000",
          status: "PENDING",
          rating: "4.4",
          ratingCount: 0,
          etaMinutes: 38,
          deliveryFee: "25.00",
        },
      ])
      .returning();

    const insertedMedicines = await tx
      .insert(medicines)
      .values(
        medicineSeed.map((item, index) => ({
          name: item[0],
          slug: item[0]
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/(^-|-$)/g, ""),
          saltComposition: item[1],
          manufacturer: item[2],
          category: item[3],
          description: item[4],
          dosageForm: item[5],
          packSize: item[6],
          mrp: item[7].toFixed(2),
          prescriptionRequired: item[8],
          imageUrl: null,
          isActive: true,
          createdAt: new Date(Date.now() - index * 1000),
        })),
      )
      .returning();

    const inventoryRows: (typeof storeInventory.$inferInsert)[] = [];
    insertedStores.forEach((store, storeIndex) => {
      insertedMedicines.forEach((medicine, medicineIndex) => {
        if (store.status === "PENDING" && medicineIndex > 12) return;
        if (storeIndex === 1 && medicineIndex % 9 === 4) return;
        if (storeIndex === 2 && medicineIndex % 7 === 3) return;
        const basePrice = Number(medicine.mrp);
        const discount =
          storeIndex === 0 ? 0.9 : storeIndex === 1 ? 0.86 : 0.82;
        inventoryRows.push({
          storeId: store.id,
          medicineId: medicine.id,
          stockQty:
            storeIndex === 2 && medicineIndex % 8 === 0
              ? 0
              : 12 + ((medicineIndex * 3 + storeIndex * 7) % 60),
          price: (Math.round(basePrice * discount * 100) / 100).toFixed(2),
          prescriptionRequired: medicine.prescriptionRequired,
        });
      });
    });
    await tx.insert(storeInventory).values(inventoryRows);
  });
}

export async function ensureSeed() {
  if (process.env.NODE_ENV === "test") return;
  if (!globalForSeed.__medSevaSeedPromise) {
    globalForSeed.__medSevaSeedPromise = seedDatabase().catch((error) => {
      globalForSeed.__medSevaSeedPromise = undefined;
      throw error;
    });
  }
  return globalForSeed.__medSevaSeedPromise;
}

export { CATEGORIES };
