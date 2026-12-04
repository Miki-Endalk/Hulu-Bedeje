# Disputes API (`/api/v1/disputes`)

Formal disagreement reporting for bookings and settlements.

---

### **1. Open a Dispute**
`POST /api/v1/disputes`  
![POST](https://img.shields.io/badge/POST-4CAF50?style=flat&labelColor=000)

**Auth:** Booking customer OR assigned artisan  
**Purpose:** Report poor service, damaged property, or non-payment.

#### Request Body
```json
{
  "bookingId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "reason": "Defective repair",
  "description": "Technician left without testing the faucet and it started leaking immediately."
}
```

#### Side Effects
* Booking status transitions to `DISPUTED`.
* Administrator notification is dispatched.

#### Response — 201 Created
```json
{
  "success": true,
  "message": "Dispute created. Admin review pending.",
  "data": {
    "disputeId": "disp_88192",
    "status": "opened"
  }
}
```

---

### **2. Get Dispute Details**
`GET /api/v1/disputes/:id`  
![GET](https://img.shields.io/badge/GET-2196F3?style=flat&labelColor=000)

**Auth:** Dispute creator, dispute counterparty, or administrator  
**Purpose:** Check status and resolution notes.

#### Response — 200 OK
```json
{
  "success": true,
  "data": {
    "id": "disp_88192",
    "bookingId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    "reason": "Defective repair",
    "description": "Technician left without testing the faucet.",
    "status": "opened",
    "resolution": null
  }
}
```