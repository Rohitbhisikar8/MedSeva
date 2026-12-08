# Med Seva

Med Seva is a hyperlocal, zero-inventory pharmacy and healthcare marketplace. Customers order from verified neighbourhood pharmacies; each store owns its price and stock, prepares the order, and a local rider completes delivery.

This implementation uses the platform-native **Next.js 16 App Router + PostgreSQL + Drizzle ORM** fullstack architecture. It includes the complete role-based web application, REST API, database schema/seed data, and an Expo Android client.

## What is included

- **Customer:** category-led storefront, brand/salt/category search, pincode discovery, store-level price/ETA comparison, persistent single-pharmacy cart, Rx attachment, checkout, cancellation, and live order tracking.
- **Pharmacist:** onboarding/profile, license status, operating hours, store-specific inventory/pricing, prescription verification, accept/reject, packing, and rider assignment.
- **Rider:** duty toggle, assigned orders, pharmacy/customer details, map navigation, pickup, and delivery completion.
- **Admin:** marketplace metrics, pharmacy/rider approvals, master catalog management, platform order monitoring, exception resolution, and fallback store rerouting.
- **Backend:** JWT sessions in HTTP-only cookies plus bearer tokens for Expo, RBAC, Zod validation, global API errors, CORS policy, normalized PostgreSQL schema, and transactional inventory/order operations.
- **Mobile:** Expo React Native app with role-based tabs and an EAS `preview` profile that outputs an installable `.apk`.

## Demo accounts

All demo passwords are `password123`.

| Role | Email |
|---|---|
| Customer | `customer@medseva.in` |
| Pharmacist (verified store) | `pharmacist@medseva.in` |
| Rider (verified, online) | `rider@medseva.in` |
| Admin | `admin@medseva.in` |

Additional seeded personas include `apollo@medseva.in`, `srisai@medseva.in`, `rider2@medseva.in`, and `pending@medseva.in` (pending pharmacy).

## 1. Web + API setup

Prerequisites: Node.js 20+, npm, and PostgreSQL 15+.

```bash
npm install
cp .env.example .env
# Update DATABASE_URL and SESSION_SECRET in .env
npx drizzle-kit push
npm run dev
```

Open `http://localhost:3000`. The first page/API request seeds demo users, four pharmacy profiles, master products, and store-level inventory. Seeding is idempotent and guarded by a PostgreSQL advisory transaction lock.

Useful commands:

```bash
npm run dev          # development server
npm run build        # production build
npm run start        # start production build
npm exec tsc -- --noEmit
npx drizzle-kit push # apply schema changes to local DB
```

## 2. Android app setup (Expo)

```bash
cd mobile
npm install
EXPO_PUBLIC_API_URL=http://YOUR_COMPUTER_LAN_IP:3000 npx expo start
```

- Android emulator: the default API URL is `http://10.0.2.2:3000`.
- Physical device: use your computer's LAN IP and keep the device on the same network.
- Web preview at port 8081/19006 is already allowed by local CORS settings.

### Build an installable APK

```bash
cd mobile
npm install -g eas-cli
eas login
eas build --platform android --profile preview
```

The `preview` profile in `mobile/eas.json` sets `android.buildType` to `apk` and `distribution` to `internal`. Replace the placeholder `EXPO_PUBLIC_API_URL` in `eas.json` with your deployed HTTPS API before building. The `production` profile creates an AAB for Play Store submission.

## 3. Core API

All responses use `{ "data": ... }` on success and `{ "error": "...", "details": ... }` on failure.

| Area | Endpoints |
|---|---|
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` |
| Catalog | `GET /api/medicines?q=&category=&pincode=&storeId=` |
| Stores | `GET /api/stores?pincode=`, `GET /api/stores/:id/inventory` |
| Orders | `GET/POST /api/orders`, `GET/PATCH /api/orders/:id/advance`, `PATCH /api/orders/:id/assign` |
| Pharmacy | `GET/PATCH /api/stores/me`, `GET/POST/PATCH /api/stores/inventory` |
| Rider | `GET/PATCH /api/rider/availability` |
| Admin | `GET /api/admin/overview`, `GET/PATCH /api/admin/verifications`, `GET/POST /api/admin/medicines`, `PATCH /api/admin/orders` |

See `docs/API.md` for payloads and import `postman/Med-Seva.postman_collection.json` into Postman.

## 4. Order integrity and lifecycle

`POST /api/orders` runs in a single database transaction:

1. Verifies the selected store is verified/open and every cart line belongs to that store.
2. Recalculates unit prices, subtotal, delivery fee, and total from database values.
3. Requires a prescription when any line is prescription-only.
4. Deducts stock with a `stockQty >= quantity` predicate, preventing concurrent overselling.
5. Creates a unique `MED-XXXXXX` code, item snapshots, and the initial status history.

Normal flow: `PLACED → ACCEPTED → PACKED → OUT_FOR_DELIVERY → DELIVERED`.

Rejected/cancelled orders restore inventory. Admins can reroute rejected or stuck orders to another verified store; the recovery transaction restores the old store when needed, validates/deducts stock at the fallback store, and reprices the order server-side.

## 5. Deployment

### Web/API

Deploy the repository root to Vercel or any Node.js 20+ host. Set:

```env
DATABASE_URL=postgresql://...
SESSION_SECRET=at-least-32-random-characters
CORS_ALLOWED_ORIGINS=https://app.example.com,https://admin.example.com
```

Run `npx drizzle-kit push` against the production database during the first release (or use reviewed Drizzle migrations for subsequent releases). The health endpoint is `/api/health`.

### Data/storage note

Prescription uploads are validated (JPG/PNG/PDF, max 2 MB) and stored as references/data URLs to keep the local demo self-contained. For high-volume production, connect the existing `prescriptionUrl` field to S3-compatible object storage and upload via short-lived signed URLs. Order APIs and role checks do not need to change.

## 6. Production checklist

- Replace all demo credentials and set a strong `SESSION_SECRET`.
- Enforce HTTPS and set exact production CORS origins.
- Use managed PostgreSQL backups and point-in-time recovery.
- Add rate limiting at the edge for login/register/order endpoints.
- Integrate a payment provider before enabling online prepaid payments; the included methods are COD/UPI-on-delivery.
- Move prescription binary data to private object storage and malware-scan uploads.
- Configure SMS/push/email notification providers for real-time customer updates.
- Review drug-license, pharmacy, privacy, and local healthcare-commerce regulations before launch.
