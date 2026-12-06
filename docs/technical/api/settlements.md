# Settlements API (`/api/v1/settlements`)

Manages automatic fee calculation upon job completion (including a 10% platform service fee) and manual offline payment confirmation.

---

### **How Settlement Calculation Works**
1. When an artisan transitions a booking to **`IN_PROGRESS`**, the backend records `bookings.started_at`.
2. When the artisan transitions the booking to **`COMPLETED`**, the backend records `bookings.completed_at` and automatically calculates:
   $$\text{hoursWorked} = \frac{\text{completed\_at} - \text{started\_at}}{3600000}$$
   $$\text{laborAmount} = \text{round}(\text{hoursWorked} \times \text{artisan.hourly\_rate}, 2)$$
   $$\text{platformFee} = \text{round}(\text{laborAmount} \times 0.10, 2)$$
   $$\text{amount} = \text{round}(\text{laborAmount} + \text{platformFee}, 2)$$
3. The backend creates a `settlement` record with `status = 'pending'` and `payment_method = null`.
4. The customer pays the total `amount` offline directly to the artisan.
5. The artisan confirms receipt and records the `paymentMethod`, transitioning the booking to **`SETTLED`**. The `platformFee` accumulates in the artisan's balance owed to Hulu-Bedeje.

---

### **1. Get Settlement for a Booking**
`GET /api/v1/settlements/booking/:bookingId`  
![GET](https://img.shields.io/badge/GET-2196F3?style=flat&labelColor=000)

**Auth:** Booking `customer`, assigned `artisan`, or `administrator`  
**Purpose:** View the calculated labor fee, 10% platform fee, total amount, and payment status for a completed booking.

#### Response — 200 OK
```json
{
  "success": true,
  "data": {
    "settlementId": "5e1a90bc-2341-4c12-9988-34bc56de78a1",
    "bookingId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    "hourlyRate": 400.00,
    "hoursWorked": 1.5,
    "laborAmount": 600.00,
    "platformFee": 60.00,
    "amount": 660.00,
    "paymentMethod": null,
    "status": "pending",
    "confirmedBy": null,
    "confirmedAt": null
  }
}
```

---

### **2. Confirm Offline Settlement**
`PATCH /api/v1/settlements/:id/confirm`  
![PATCH](https://img.shields.io/badge/PATCH-FFC107?style=flat&labelColor=000)

**Auth:** Assigned `artisan` only  
**Purpose:** Confirm receipt of offline payment from the customer and record the payment method used. Transitions booking status to **`SETTLED`** and adds `platformFee` to the artisan's accumulated platform dues.

#### Request Body
```json
{
  "paymentMethod": "telebirr_transfer"
}
```
*(Allowed `paymentMethod` values: `'cash'`, `'telebirr_transfer'`, `'cbe_transfer'`)*

#### Validations & Business Rules (BR-08)
* Settlement must exist and currently be in `'pending'` status.
* Booking must be in **`COMPLETED`** status.
* Only the assigned artisan on that booking can confirm receipt (returns **403 Forbidden** otherwise).
* Inside a single transaction:
  * Updates `settlements.status = 'confirmed'`, `payment_method`, `confirmed_by = req.user.id`, and `confirmed_at = NOW()`.
  * Updates `bookings.status = 'SETTLED'`.

#### Response — 200 OK
```json
{
  "success": true,
  "message": "Settlement confirmed. Booking is now SETTLED.",
  "data": {
    "settlementId": "5e1a90bc-2341-4c12-9988-34bc56de78a1",
    "bookingStatus": "SETTLED",
    "settlementStatus": "confirmed",
    "laborAmount": 600.00,
    "platformFee": 60.00,
    "amount": 660.00,
    "paymentMethod": "telebirr_transfer",
    "confirmedAt": "2026-11-15T16:30:00Z"
  }
}
```