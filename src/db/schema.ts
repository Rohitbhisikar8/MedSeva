import { relations } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const userRoleEnum = pgEnum("user_role", [
  "ROLE_CUSTOMER",
  "ROLE_PHARMACIST",
  "ROLE_RIDER",
  "ROLE_ADMIN",
]);

export const verificationStatusEnum = pgEnum("verification_status", [
  "PENDING",
  "VERIFIED",
  "REJECTED",
]);

export const orderStatusEnum = pgEnum("order_status", [
  "PLACED",
  "ACCEPTED",
  "PACKED",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "REJECTED",
  "CANCELLED",
]);

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    fullName: text("full_name").notNull(),
    email: text("email").notNull(),
    phone: text("phone").notNull(),
    passwordHash: text("password_hash").notNull(),
    role: userRoleEnum("role").notNull().default("ROLE_CUSTOMER"),
    isActive: boolean("is_active").notNull().default(true),
    isVerified: boolean("is_verified").notNull().default(false),
    isOnline: boolean("is_online").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [uniqueIndex("users_email_unique").on(table.email)],
);

export const pharmacyStores = pgTable(
  "pharmacy_stores",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    licenseNumber: text("license_number").notNull(),
    phone: text("phone").notNull(),
    email: text("email").notNull(),
    addressLine: text("address_line").notNull(),
    city: text("city").notNull(),
    state: text("state").notNull(),
    pincode: text("pincode").notNull(),
    latitude: numeric("latitude", { precision: 10, scale: 7 }),
    longitude: numeric("longitude", { precision: 10, scale: 7 }),
    openingTime: text("opening_time").notNull().default("08:00"),
    closingTime: text("closing_time").notNull().default("22:00"),
    status: verificationStatusEnum("status").notNull().default("PENDING"),
    rating: numeric("rating", { precision: 2, scale: 1 })
      .notNull()
      .default("4.5"),
    ratingCount: integer("rating_count").notNull().default(0),
    etaMinutes: integer("eta_minutes").notNull().default(35),
    deliveryFee: numeric("delivery_fee", { precision: 10, scale: 2 })
      .notNull()
      .default("29.00"),
    isOpen: boolean("is_open").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("pharmacy_stores_slug_unique").on(table.slug),
    uniqueIndex("pharmacy_stores_license_unique").on(table.licenseNumber),
    index("pharmacy_stores_pincode_idx").on(table.pincode),
    index("pharmacy_stores_status_idx").on(table.status),
  ],
);

export const medicines = pgTable(
  "medicines",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    saltComposition: text("salt_composition").notNull(),
    manufacturer: text("manufacturer").notNull(),
    category: text("category").notNull(),
    description: text("description").notNull(),
    dosageForm: text("dosage_form").notNull().default("Tablet"),
    packSize: text("pack_size").notNull().default("1 strip"),
    imageUrl: text("image_url"),
    prescriptionRequired: boolean("prescription_required")
      .notNull()
      .default(false),
    mrp: numeric("mrp", { precision: 10, scale: 2 }).notNull(),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("medicines_slug_unique").on(table.slug),
    index("medicines_category_idx").on(table.category),
    index("medicines_name_idx").on(table.name),
  ],
);

export const storeInventory = pgTable(
  "store_inventory",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => pharmacyStores.id, { onDelete: "cascade" }),
    medicineId: uuid("medicine_id")
      .notNull()
      .references(() => medicines.id, { onDelete: "restrict" }),
    stockQty: integer("stock_qty").notNull().default(0),
    price: numeric("price", { precision: 10, scale: 2 }).notNull(),
    prescriptionRequired: boolean("prescription_required")
      .notNull()
      .default(false),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("store_inventory_store_medicine_unique").on(
      table.storeId,
      table.medicineId,
    ),
    index("store_inventory_store_idx").on(table.storeId),
    index("store_inventory_medicine_idx").on(table.medicineId),
  ],
);

export const pharmacyOrders = pgTable(
  "pharmacy_orders",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderCode: text("order_code").notNull(),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    storeId: uuid("store_id")
      .notNull()
      .references(() => pharmacyStores.id, { onDelete: "restrict" }),
    riderId: uuid("rider_id").references(() => users.id, {
      onDelete: "set null",
    }),
    status: orderStatusEnum("status").notNull().default("PLACED"),
    subtotal: numeric("subtotal", { precision: 10, scale: 2 }).notNull(),
    deliveryFee: numeric("delivery_fee", { precision: 10, scale: 2 }).notNull(),
    totalAmount: numeric("total_amount", { precision: 10, scale: 2 }).notNull(),
    paymentMethod: text("payment_method").notNull().default("COD"),
    paymentStatus: text("payment_status").notNull().default("PENDING"),
    prescriptionUrl: text("prescription_url"),
    prescriptionVerified: boolean("prescription_verified")
      .notNull()
      .default(false),
    deliveryName: text("delivery_name").notNull(),
    deliveryPhone: text("delivery_phone").notNull(),
    deliveryAddressLine: text("delivery_address_line").notNull(),
    deliveryCity: text("delivery_city").notNull(),
    deliveryState: text("delivery_state").notNull(),
    deliveryPincode: text("delivery_pincode").notNull(),
    customerNote: text("customer_note"),
    rejectionReason: text("rejection_reason"),
    placedAt: timestamp("placed_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
    packedAt: timestamp("packed_at", { withTimezone: true }),
    pickedUpAt: timestamp("picked_up_at", { withTimezone: true }),
    deliveredAt: timestamp("delivered_at", { withTimezone: true }),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("pharmacy_orders_code_unique").on(table.orderCode),
    index("pharmacy_orders_customer_idx").on(table.customerId),
    index("pharmacy_orders_store_idx").on(table.storeId),
    index("pharmacy_orders_rider_idx").on(table.riderId),
    index("pharmacy_orders_status_idx").on(table.status),
  ],
);

export const orderItems = pgTable(
  "order_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => pharmacyOrders.id, { onDelete: "cascade" }),
    medicineId: uuid("medicine_id")
      .notNull()
      .references(() => medicines.id, { onDelete: "restrict" }),
    inventoryId: uuid("inventory_id").references(() => storeInventory.id, {
      onDelete: "set null",
    }),
    medicineName: text("medicine_name").notNull(),
    quantity: integer("quantity").notNull(),
    unitPrice: numeric("unit_price", { precision: 10, scale: 2 }).notNull(),
    lineTotal: numeric("line_total", { precision: 10, scale: 2 }).notNull(),
    prescriptionRequired: boolean("prescription_required")
      .notNull()
      .default(false),
  },
  (table) => [index("order_items_order_idx").on(table.orderId)],
);

export const orderStatusHistory = pgTable(
  "order_status_history",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => pharmacyOrders.id, { onDelete: "cascade" }),
    status: orderStatusEnum("status").notNull(),
    note: text("note"),
    actorId: uuid("actor_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("order_status_history_order_idx").on(table.orderId)],
);

export const usersRelations = relations(users, ({ many }) => ({
  stores: many(pharmacyStores),
  customerOrders: many(pharmacyOrders, { relationName: "customerOrders" }),
  riderOrders: many(pharmacyOrders, { relationName: "riderOrders" }),
}));

export const storesRelations = relations(pharmacyStores, ({ one, many }) => ({
  owner: one(users, {
    fields: [pharmacyStores.ownerId],
    references: [users.id],
  }),
  inventory: many(storeInventory),
  orders: many(pharmacyOrders),
}));

export const medicinesRelations = relations(medicines, ({ many }) => ({
  inventory: many(storeInventory),
  orderItems: many(orderItems),
}));

export const inventoryRelations = relations(storeInventory, ({ one }) => ({
  store: one(pharmacyStores, {
    fields: [storeInventory.storeId],
    references: [pharmacyStores.id],
  }),
  medicine: one(medicines, {
    fields: [storeInventory.medicineId],
    references: [medicines.id],
  }),
}));

export const ordersRelations = relations(pharmacyOrders, ({ one, many }) => ({
  customer: one(users, {
    fields: [pharmacyOrders.customerId],
    references: [users.id],
    relationName: "customerOrders",
  }),
  rider: one(users, {
    fields: [pharmacyOrders.riderId],
    references: [users.id],
    relationName: "riderOrders",
  }),
  store: one(pharmacyStores, {
    fields: [pharmacyOrders.storeId],
    references: [pharmacyStores.id],
  }),
  items: many(orderItems),
  history: many(orderStatusHistory),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(pharmacyOrders, {
    fields: [orderItems.orderId],
    references: [pharmacyOrders.id],
  }),
  medicine: one(medicines, {
    fields: [orderItems.medicineId],
    references: [medicines.id],
  }),
}));

export const historyRelations = relations(orderStatusHistory, ({ one }) => ({
  order: one(pharmacyOrders, {
    fields: [orderStatusHistory.orderId],
    references: [pharmacyOrders.id],
  }),
}));

export type User = typeof users.$inferSelect;
export type PharmacyStore = typeof pharmacyStores.$inferSelect;
export type Medicine = typeof medicines.$inferSelect;
export type StoreInventory = typeof storeInventory.$inferSelect;
export type PharmacyOrder = typeof pharmacyOrders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
export type OrderStatus = (typeof orderStatusEnum.enumValues)[number];
