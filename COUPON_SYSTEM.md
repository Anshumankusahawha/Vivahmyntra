# VivahMyntra Coupon System Documentation (`VIVAH2027`)

## 1. Coupon Rules

| Field | Value |
| --- | --- |
| Code | `VIVAH2027` (case-insensitive; trimmed and uppercased server-side) |
| Discount Type | Fixed (`₹100`) |
| Applies To | Advance payment only (`ADVANCE_ONLY`) |
| Minimum Advance | Strictly greater than `₹200` (`advance > 200`, so `₹201` passes and `₹200` is rejected) |
| Customer Eligibility | Authenticated first-time customers only (no prior paid/completed online service bookings) |
| Usage Limit | One successful redemption per customer account, lifetime |
| Reservation TTL | `30` minutes (cleared while manual UPI proof is under admin review) |
| Auto-Apply | Disabled — customer must manually enter the code and click **Apply** |

## 2. Payment Calculation Formula

Discount applies **only** to the advance payment:

```text
Original Advance = Server-calculated booking advance (never trusted from client)
Coupon Discount  = min(coupon.discountAmount, Original Advance)   // ₹100 for VIVAH2027
Final Advance    = max(0, Original Advance - Coupon Discount)     // UPI QR payable amount
Remaining Balance = max(0, Total Service Price - Original Advance) // Unchanged
```

Example (`Total = ₹10,000`, `Original Advance = ₹1,000`, `Coupon = VIVAH2027`):
- Total service price: `₹10,000` (unchanged)
- Original advance: `₹1,000`
- Coupon discount: `−₹100`
- Final advance payable via UPI: `₹900`
- Remaining balance (offline to vendor): `₹9,000` (unchanged — vendor is never penalized for the platform coupon)

Example (`Original Advance = ₹500`, `Coupon = VIVAH2027`):
- Original advance: `₹500`
- Coupon discount: `−₹100`
- Final advance payable via UPI: `₹400`

Example (`Original Advance = ₹201`, `Coupon = VIVAH2027`):
- Original advance: `₹201`
- Coupon discount: `−₹100`
- Final advance payable via UPI: `₹101`

Example (`Original Advance = ₹200`, `Coupon = VIVAH2027`):
- Rejected (`400`, `MIN_ADVANCE_NOT_MET`)

## 3. Redemption Lifecycle (Manual UPI Workflow)

```text
[Customer clicks Apply]
         │
         ▼
    RESERVED  ──(30 min TTL elapsed without proof)──► EXPIRED (booking restored)
         │  ──(Customer clicks Remove)──────────────► RELEASED (booking restored)
         │  ──(Booking rejected/cancelled)──────────► RELEASED (booking restored)
         │
   [Customer submits UPI proof (UTR + Screenshot)]
         │
         ▼
VERIFICATION_PENDING  (expiresAt cleared — never expires while admin reviews)
         │
         ├──[Admin approves payment]──► REDEEMED (PERMANENT lifetime consumption)
         ├──[Admin rejects payment]───► RELEASED (booking restored; customer may re-apply)
         └──[Admin requests clearer screenshot]──► stays VERIFICATION_PENDING
```

## 4. Database Schema & Indexes

### `Coupon` (`server/models/Coupon.js`)
Seeded idempotently on startup via `server/config/initCoupons.js` (no dummy redemptions).

### `CouponRedemption` (`server/models/CouponRedemption.js`)
Partial unique indexes enforce atomicity and prevent race conditions across multiple browser tabs or concurrent requests:

1. `unique_active_coupon_per_customer`:
   - Key: `{ couponCode: 1, customer: 1 }`
   - Unique: `true`
   - Partial filter: `{ status: { $in: ["RESERVED", "VERIFICATION_PENDING", "REDEEMED"] } }`
2. `unique_active_coupon_per_booking`:
   - Key: `{ booking: 1, couponCode: 1 }`
   - Unique: `true`
   - Partial filter: `{ status: { $in: ["RESERVED", "VERIFICATION_PENDING", "REDEEMED"] } }`

### Additive Fields on `Booking` & `Payment`
Existing records remain 100% backward compatible:
- `originalAdvanceAmount` (`Number`, default `0`)
- `couponCode` (`String`, default `""`, uppercase, trim)
- `couponDiscount` (`Number`, default `0`, min `0`)
- `couponStatus` (`Enum`: `"None" | "Reserved" | "Verification Pending" | "Redeemed" | "Released" | "Expired"`, default `"None"`)
- `couponRedemption` (`ObjectId` ref `CouponRedemption`, default `null`)
- `couponExpiresAt` (`Date`, default `null` — on `Booking` only)

## 5. API Endpoints

### Customer (Authenticated `role === "user"`)
- `GET /api/coupons/eligibility?code=VIVAH2027&bookingId=<id>` — Validates eligibility without reserving.
- `POST /api/coupons/apply` (`{ code, bookingId }`) — Reserves coupon on an accepted booking. Rejects any client-supplied pricing/discount/eligibility fields (`400 TAMPERED_FIELDS_REJECTED`).
- `POST /api/coupons/remove` (`{ bookingId }`) — Releases a `RESERVED` coupon and restores the original advance amount (blocked once `Verification Pending` or `Paid`).

### Admin (Authenticated `role === "admin"`)
- `GET /api/admin/coupons` — Lists coupon definitions and aggregate usage stats.
- `GET /api/admin/coupons/redemptions` — Lists coupon usage records (customer name/ID, coupon code, booking ID, original/discount/final advance, redemption status, payment verification status, redemption date). Intentionally omits sensitive payment proof fields (`screenshotFilename`, `screenshotUrl`, `screenshotOriginalName`, `utrNumber`).
- `POST /api/admin/coupons/expire-stale` — Manually releases expired `RESERVED` holds (also runs lazily on eligibility checks, apply, checkout load, proof submit, and admin queries).

## 6. Error Codes

| HTTP | Code | Meaning |
| --- | --- | --- |
| 400 | `COUPON_REQUIRED` | Empty coupon input |
| 400 | `MIN_ADVANCE_NOT_MET` | Advance is not strictly greater than ₹200 |
| 400 | `COUPON_INACTIVE` / `COUPON_EXPIRED` / `COUPON_NOT_STARTED` | Coupon inactive or outside valid window |
| 400 | `TAMPERED_FIELDS_REJECTED` | Request attempted to supply client-side discount or amount fields |
| 400 | `BOOKING_NOT_ACCEPTED` | Booking not yet accepted by vendor |
| 400 | `OFFLINE_BOOKING_NOT_ELIGIBLE` | Offline bookings do not support online coupons |
| 400 | `PAYMENT_ALREADY_PAID` | Advance already verified and paid |
| 403 | `BOOKING_OWNERSHIP_REQUIRED` | Booking belongs to another customer |
| 403 | `NOT_FIRST_TIME_CUSTOMER` | Customer already has a completed/paid service booking |
| 404 | `INVALID_COUPON` | Unknown coupon code |
| 409 | `COUPON_ALREADY_USED` | Coupon already permanently redeemed by this customer |
| 409 | `COUPON_RESERVED_ELSEWHERE` | Coupon currently reserved on another pending booking |
| 409 | `COUPON_RESERVATION_EXPIRED` | Hold expired right before proof submission; booking restored |
| 409 | `PAYMENT_VERIFICATION_PENDING` | Coupon locked while payment proof awaits admin review |

## 7. Security & Testing

- Never trusts frontend discount, advance, or eligibility fields.
- Enforces booking ownership and role-based middleware on every route.
- Uses atomic conditional updates on MongoDB (`findOneAndUpdate`) and partial unique indexes to prevent duplicate reservations, duplicate redemptions, and double-approvals.
- Existing manual UPI flow and bookings without coupons are preserved intact.
- Run mock HTTP tests without touching production data:
  - `node server/test_coupon_system_mock.js`
  - `node server/test_manual_upi_payment_mock.js`
