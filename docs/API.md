# Med Seva API examples

Base URL: `http://localhost:3000`  
Web clients authenticate using the HTTP-only session cookie. Mobile/API clients can use `Authorization: Bearer <token>` returned by login/register.

## Register a customer

```http
POST /api/auth/register
Content-Type: application/json

{
  "fullName": "Ananya Rao",
  "email": "ananya@example.com",
  "phone": "9876543210",
  "password": "securePass123",
  "role": "ROLE_CUSTOMER"
}
```

## Register a pharmacy

```json
{
  "fullName": "Pharmacy Owner",
  "email": "owner@example.com",
  "phone": "9876543211",
  "password": "securePass123",
  "role": "ROLE_PHARMACIST",
  "storeName": "Care Plus Pharmacy",
  "licenseNumber": "KA-BLR-2026-1234",
  "addressLine": "12, 5th Cross, HSR Layout",
  "city": "Bengaluru",
  "state": "Karnataka",
  "pincode": "560102"
}
```

## Login

```json
{
  "email": "customer@medseva.in",
  "password": "password123"
}
```

## Place an order

`inventoryId` values come from `GET /api/medicines?pincode=560102`; totals are intentionally **not** supplied by the client.

```http
POST /api/orders
Authorization: Bearer <customer-token>
Content-Type: application/json

{
  "storeId": "<store-uuid>",
  "items": [
    { "inventoryId": "<inventory-uuid>", "quantity": 2 },
    { "inventoryId": "<inventory-uuid-2>", "quantity": 1 }
  ],
  "delivery": {
    "name": "Aarav Sharma",
    "phone": "9000000002",
    "addressLine": "42, 14th Cross, HSR Layout",
    "city": "Bengaluru",
    "state": "Karnataka",
    "pincode": "560102"
  },
  "prescriptionUrl": "data:image/jpeg;base64,... or https://storage.example.com/rx.pdf",
  "customerNote": "Please call before delivery",
  "paymentMethod": "COD"
}
```

Possible errors: `400` missing prescription/invalid payload, `401` unauthenticated, `403` wrong role, `409` store closed/item unavailable/insufficient stock.

## Advance an order

```http
PATCH /api/orders/<order-uuid>/advance
Authorization: Bearer <token>
Content-Type: application/json

{ "action": "ACCEPT" }
```

Supported role-aware actions:

- Pharmacist: `VERIFY_PRESCRIPTION`, `ACCEPT`, `REJECT`, `PACK`
- Rider: `PICKUP`, `DELIVER`
- Customer: `CANCEL` while `PLACED`
- Admin: all operational actions

Rejection body:

```json
{ "action": "REJECT", "reason": "Azithromycin stock is unavailable" }
```

## Assign a rider

```http
PATCH /api/orders/<order-uuid>/assign
Authorization: Bearer <pharmacist-or-admin-token>
Content-Type: application/json

{}
```

Pass `{ "riderId": "<rider-uuid>" }` to select a specific verified rider. An empty body selects the first verified online rider.

## Add/update pharmacy inventory

```http
POST /api/stores/inventory
Authorization: Bearer <pharmacist-token>
Content-Type: application/json

{
  "medicineId": "<master-medicine-uuid>",
  "stockQty": 40,
  "price": 104.50,
  "prescriptionRequired": true
}
```

Update:

```json
{
  "inventoryId": "<inventory-uuid>",
  "stockQty": 35,
  "price": 102.00,
  "prescriptionRequired": true
}
```

## Rider availability

```http
PATCH /api/rider/availability
Authorization: Bearer <rider-token>
Content-Type: application/json

{ "isOnline": true }
```

## Verify a pharmacy or rider

```http
PATCH /api/admin/verifications
Authorization: Bearer <admin-token>
Content-Type: application/json

{
  "kind": "STORE",
  "id": "<store-uuid>",
  "status": "VERIFIED"
}
```

Use `"kind": "RIDER"` for riders, or `"status": "REJECTED"` to reject an application.

## Reroute an exception order

```http
PATCH /api/admin/orders
Authorization: Bearer <admin-token>
Content-Type: application/json

{
  "orderId": "<order-uuid>",
  "storeId": "<fallback-store-uuid>"
}
```

The target store must be verified/open, stock every item, and have sufficient quantity. Prices and totals are recalculated from the target store's inventory.
