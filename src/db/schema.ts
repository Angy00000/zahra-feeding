import {
  pgTable, pgEnum, serial, integer, text, boolean, timestamp, jsonb, uniqueIndex, index, primaryKey,
} from "drizzle-orm/pg-core";

export const adminRole = pgEnum("admin_role", ["owner", "staff"]);
export const orderStatus = pgEnum("order_status", [
  "pending", "paid", "preparing", "shipped", "delivered", "cancelled",
]);
export const paymentMethod = pgEnum("payment_method", ["cod", "wave", "orange_money"]);
export const paymentStatus = pgEnum("payment_status", [
  "awaiting", "to_verify", "succeeded", "failed", "refunded",
]);
export const promoType = pgEnum("promo_type", ["percent", "amount"]);
export const stockReason = pgEnum("stock_reason", ["sale", "cancel", "adjustment", "return", "initial"]);

const ts = (name: string) => timestamp(name, { withTimezone: true }).defaultNow().notNull();

export const admins = pgTable("admins", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  passwordHash: text("password_hash").notNull(),
  role: adminRole("role").notNull().default("staff"),
  active: boolean("active").notNull().default(true),
  createdAt: ts("created_at"),
}, (t) => [uniqueIndex("admins_email_idx").on(t.email)]);

export const customers = pgTable("customers", {
  id: serial("id").primaryKey(),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  passwordHash: text("password_hash").notNull(),
  createdAt: ts("created_at"),
}, (t) => [uniqueIndex("customers_email_idx").on(t.email)]);

export const deliveryZones = pgTable("delivery_zones", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  fee: integer("fee").notNull(),
  delay: text("delay").notNull().default(""),
  codAllowed: boolean("cod_allowed").notNull().default(true),
  isPickup: boolean("is_pickup").notNull().default(false),
  active: boolean("active").notNull().default(true),
  position: integer("position").notNull().default(0),
});

export const addresses = pgTable("addresses", {
  id: serial("id").primaryKey(),
  customerId: integer("customer_id").notNull().references(() => customers.id, { onDelete: "cascade" }),
  label: text("label").notNull().default("Domicile"),
  zoneId: integer("zone_id").references(() => deliveryZones.id, { onDelete: "set null" }),
  address: text("address").notNull(),
  landmark: text("landmark").notNull().default(""),
  phone: text("phone").notNull(),
});

export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull(),
  parentId: integer("parent_id"),
  description: text("description").notNull().default(""),
  position: integer("position").notNull().default(0),
  active: boolean("active").notNull().default(true),
}, (t) => [uniqueIndex("categories_slug_idx").on(t.slug)]);

export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull(),
  description: text("description").notNull().default(""),
  details: text("details").notNull().default(""),
  categoryId: integer("category_id").references(() => categories.id, { onDelete: "set null" }),
  price: integer("price").notNull(),
  compareAtPrice: integer("compare_at_price"),
  isNew: boolean("is_new").notNull().default(false),
  isFeatured: boolean("is_featured").notNull().default(false),
  published: boolean("published").notNull().default(false),
  isDemo: boolean("is_demo").notNull().default(false),
  createdAt: ts("created_at"),
  updatedAt: ts("updated_at"),
}, (t) => [uniqueIndex("products_slug_idx").on(t.slug), index("products_category_idx").on(t.categoryId)]);

export const productImages = pgTable("product_images", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  url: text("url").notNull(),
  alt: text("alt").notNull().default(""),
  color: text("color"),
  position: integer("position").notNull().default(0),
}, (t) => [index("product_images_product_idx").on(t.productId)]);

export const variants = pgTable("variants", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  size: text("size").notNull(),
  color: text("color").notNull(),
  colorHex: text("color_hex").notNull().default("#cccccc"),
  sku: text("sku").notNull().default(""),
  stock: integer("stock").notNull().default(0),
  reserved: integer("reserved").notNull().default(0),
  price: integer("price"),
  active: boolean("active").notNull().default(true),
}, (t) => [
  index("variants_product_idx").on(t.productId),
  uniqueIndex("variants_combo_idx").on(t.productId, t.size, t.color),
]);

export const stockMovements = pgTable("stock_movements", {
  id: serial("id").primaryKey(),
  variantId: integer("variant_id").notNull().references(() => variants.id, { onDelete: "cascade" }),
  quantity: integer("quantity").notNull(),
  reason: stockReason("reason").notNull(),
  orderId: integer("order_id"),
  note: text("note").notNull().default(""),
  createdAt: ts("created_at"),
});

export const couriers = pgTable("couriers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  zones: text("zones").notNull().default(""),
  active: boolean("active").notNull().default(true),
});

export const promoCodes = pgTable("promo_codes", {
  id: serial("id").primaryKey(),
  code: text("code").notNull(),
  type: promoType("type").notNull(),
  value: integer("value").notNull(),
  minAmount: integer("min_amount").notNull().default(0),
  startsAt: timestamp("starts_at", { withTimezone: true }),
  endsAt: timestamp("ends_at", { withTimezone: true }),
  usageLimit: integer("usage_limit"),
  usedCount: integer("used_count").notNull().default(0),
  active: boolean("active").notNull().default(true),
}, (t) => [uniqueIndex("promo_codes_code_idx").on(t.code)]);

export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  number: text("number").notNull(),
  trackingToken: text("tracking_token").notNull(),
  customerId: integer("customer_id").references(() => customers.id, { onDelete: "set null" }),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  phone: text("phone").notNull(),
  email: text("email").notNull().default(""),
  zoneId: integer("zone_id").references(() => deliveryZones.id, { onDelete: "set null" }),
  zoneName: text("zone_name").notNull(),
  address: text("address").notNull(),
  landmark: text("landmark").notNull().default(""),
  note: text("note").notNull().default(""),
  subtotal: integer("subtotal").notNull(),
  deliveryFee: integer("delivery_fee").notNull(),
  discount: integer("discount").notNull().default(0),
  total: integer("total").notNull(),
  promoCode: text("promo_code"),
  paymentMethod: paymentMethod("payment_method").notNull(),
  paymentStatus: paymentStatus("payment_status").notNull().default("awaiting"),
  status: orderStatus("status").notNull().default("pending"),
  courierId: integer("courier_id").references(() => couriers.id, { onDelete: "set null" }),
  stockReleased: boolean("stock_released").notNull().default(false),
  createdAt: ts("created_at"),
  updatedAt: ts("updated_at"),
}, (t) => [
  uniqueIndex("orders_number_idx").on(t.number),
  uniqueIndex("orders_tracking_idx").on(t.trackingToken),
  index("orders_status_idx").on(t.status),
  index("orders_created_idx").on(t.createdAt),
]);

export const orderItems = pgTable("order_items", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  variantId: integer("variant_id").references(() => variants.id, { onDelete: "set null" }),
  productId: integer("product_id").references(() => products.id, { onDelete: "set null" }),
  productName: text("product_name").notNull(),
  size: text("size").notNull(),
  color: text("color").notNull(),
  unitPrice: integer("unit_price").notNull(),
  quantity: integer("quantity").notNull(),
  imageUrl: text("image_url"),
}, (t) => [index("order_items_order_idx").on(t.orderId)]);

export const orderStatusHistory = pgTable("order_status_history", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  fromStatus: text("from_status"),
  toStatus: text("to_status").notNull(),
  author: text("author").notNull(),
  note: text("note").notNull().default(""),
  createdAt: ts("created_at"),
});

export const shipments = pgTable("shipments", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  courierId: integer("courier_id").references(() => couriers.id, { onDelete: "set null" }),
  shippedAt: timestamp("shipped_at", { withTimezone: true }),
  deliveredAt: timestamp("delivered_at", { withTimezone: true }),
});

export const payments = pgTable("payments", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  method: paymentMethod("method").notNull(),
  amount: integer("amount").notNull(),
  currency: text("currency").notNull().default("XOF"),
  status: paymentStatus("status").notNull().default("awaiting"),
  providerReference: text("provider_reference"),
  customerReference: text("customer_reference"),
  verifiedBy: text("verified_by"),
  verifiedAt: timestamp("verified_at", { withTimezone: true }),
  createdAt: ts("created_at"),
}, (t) => [index("payments_order_idx").on(t.orderId)]);

export const paymentEvents = pgTable("payment_events", {
  id: serial("id").primaryKey(),
  provider: text("provider").notNull(),
  eventId: text("event_id").notNull(),
  type: text("type").notNull(),
  payload: jsonb("payload").notNull(),
  processedAt: timestamp("processed_at", { withTimezone: true }),
  createdAt: ts("created_at"),
}, (t) => [uniqueIndex("payment_events_unique_idx").on(t.provider, t.eventId)]);

export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").references(() => orders.id, { onDelete: "cascade" }),
  channel: text("channel").notNull(),
  recipient: text("recipient").notNull(),
  status: text("status").notNull(),
  detail: text("detail").notNull().default(""),
  createdAt: ts("created_at"),
});

export const contactMessages = pgTable("contact_messages", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone").notNull().default(""),
  email: text("email").notNull().default(""),
  message: text("message").notNull(),
  read: boolean("read").notNull().default(false),
  createdAt: ts("created_at"),
});

export const settings = pgTable("settings", {
  key: text("key").notNull(),
  value: text("value").notNull(),
}, (t) => [primaryKey({ columns: [t.key] })]);

export const loginAttempts = pgTable("login_attempts", {
  id: serial("id").primaryKey(),
  key: text("key").notNull(),
  createdAt: ts("created_at"),
}, (t) => [index("login_attempts_key_idx").on(t.key, t.createdAt)]);
