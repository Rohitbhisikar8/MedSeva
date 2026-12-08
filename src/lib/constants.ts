export const CATEGORIES = [
  "Medicines & Pharmacy",
  "Kids & Baby Care",
  "Women's Health & Wellness",
  "Cosmetics & Skincare",
] as const;

export const ORDER_FLOW = [
  "PLACED",
  "ACCEPTED",
  "PACKED",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
] as const;

export const CATEGORY_META = {
  "Medicines & Pharmacy": {
    short: "Medicines",
    description: "Everyday essentials, chronic care & wellness",
    color: "red",
  },
  "Kids & Baby Care": {
    short: "Kids & Baby",
    description: "Gentle care for your little ones",
    color: "amber",
  },
  "Women's Health & Wellness": {
    short: "Women's Health",
    description: "Personal care, nutrition & wellness",
    color: "violet",
  },
  "Cosmetics & Skincare": {
    short: "Cosmetics",
    description: "Dermatologist-loved beauty & skin essentials",
    color: "emerald",
  },
} as const;

export const DEMO_PASSWORD = "password123";

export function formatCurrency(value: number | string) {
  const amount = typeof value === "string" ? Number(value) : value;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number.isFinite(amount) ? amount : 0);
}

export function statusLabel(status: string) {
  return status
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}
