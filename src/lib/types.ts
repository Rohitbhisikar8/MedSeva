export type Role =
  | "ROLE_CUSTOMER"
  | "ROLE_PHARMACIST"
  | "ROLE_RIDER"
  | "ROLE_ADMIN";

export type AppUser = {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: Role;
  isVerified: boolean;
  isOnline?: boolean;
  createdAt?: string;
};

export type Offer = {
  inventoryId: string;
  stockQty: number;
  price: string;
  prescriptionRequired: boolean;
  storeId: string;
  storeName: string;
  storePincode: string;
  storeRating: string;
  etaMinutes: number;
  deliveryFee: string;
};

export type Product = {
  id: string;
  name: string;
  slug: string;
  saltComposition: string;
  manufacturer: string;
  category: string;
  description: string;
  dosageForm: string;
  packSize: string;
  imageUrl: string | null;
  mrp: string;
  prescriptionRequired: boolean;
  offers: Offer[];
};

export type Store = {
  id: string;
  name: string;
  slug?: string;
  phone: string;
  addressLine: string;
  city: string;
  state: string;
  pincode: string;
  rating: string;
  ratingCount: number;
  etaMinutes: number;
  deliveryFee: string;
  openingTime: string;
  closingTime: string;
  isOpen: boolean;
  inventoryCount?: number;
  status?: string;
  licenseNumber?: string;
  email?: string;
  ownerId?: string;
};

export type OrderLineItem = {
  id: string;
  orderId: string;
  medicineId: string;
  inventoryId: string | null;
  medicineName: string;
  quantity: number;
  unitPrice: string;
  lineTotal: string;
  prescriptionRequired: boolean;
};

export type OrderHistory = {
  id: string;
  orderId: string;
  status: string;
  note: string | null;
  actorId: string | null;
  createdAt: string;
};

export type Order = {
  id: string;
  orderCode: string;
  customerId: string;
  storeId: string;
  riderId: string | null;
  status: string;
  subtotal: string;
  deliveryFee: string;
  totalAmount: string;
  paymentMethod: string;
  paymentStatus: string;
  prescriptionUrl: string | null;
  prescriptionVerified: boolean;
  deliveryName: string;
  deliveryPhone: string;
  deliveryAddressLine: string;
  deliveryCity: string;
  deliveryState: string;
  deliveryPincode: string;
  customerNote: string | null;
  rejectionReason: string | null;
  placedAt: string;
  acceptedAt: string | null;
  packedAt: string | null;
  pickedUpAt: string | null;
  deliveredAt: string | null;
  updatedAt: string;
  store: Store;
  customer: { id: string; fullName: string; email: string; phone: string };
  rider: {
    id: string;
    fullName: string;
    phone: string;
    isOnline?: boolean;
  } | null;
  items: OrderLineItem[];
  history?: OrderHistory[];
};

export type InventoryRecord = {
  inventory: {
    id: string;
    storeId: string;
    medicineId: string;
    stockQty: number;
    price: string;
    prescriptionRequired: boolean;
    updatedAt: string;
  };
  medicine: {
    id: string;
    name: string;
    category: string;
    saltComposition: string;
    manufacturer: string;
    packSize: string;
    mrp: string;
    prescriptionRequired: boolean;
  };
};
