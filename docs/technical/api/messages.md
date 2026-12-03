# Messages API (`/api/v1/messages`)

In-app direct messaging linked to specific bookings.

---

### **1. Send Booking Message**
`POST /api/v1/messages`  
![POST](https://img.shields.io/badge/POST-4CAF50?style=flat&labelColor=000)

**Auth:** Booking customer or assigned artisan  
**Purpose:** Send a coordination message regarding an active booking.

#### Request Body
```json
{
  "bookingId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "senderId": "usr_artisan_44",
  "receiverId": "usr_98a7sd8f7a6sd",
  "message": "Hello, I am near the clinic at the gate. Could you please open?"
}
```

#### Validations & RBAC (FR-42)
* `bookingId`, `senderId`, `receiverId`, and `message` are required.
* Backend must verify `senderId === req.user.id` from the authenticated session (prevents identity spoofing).
* Both `senderId` and `receiverId` must be the participants on the booking (customer and assigned artisan). Non-participants return **403 Forbidden**.

#### Response — 201 Created
```json
{
  "success": true,
  "data": {
    "messageId": "msg_00129",
    "bookingId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    "senderId": "usr_artisan_44",
    "receiverId": "usr_98a7sd8f7a6sd",
    "message": "Hello, I am near the clinic at the gate. Could you please open?",
    "createdAt": "2026-11-15T13:55:00Z"
  }
}
```

---

### **2. Get Booking Conversation**
`GET /api/v1/messages/:bookingId`  
![GET](https://img.shields.io/badge/GET-2196F3?style=flat&labelColor=000)

**Auth:** Booking customer, assigned artisan, or administrator  
**Purpose:** Retrieve conversation history for a booking.

#### Response — 200 OK
```json
{
  "success": true,
  "data": [
    {
      "id": "msg_00129",
      "bookingId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
      "senderId": "usr_artisan_44",
      "receiverId": "usr_98a7sd8f7a6sd",
      "senderRole": "artisan",
      "message": "Hello, I am near the clinic at the gate.",
      "createdAt": "2026-11-15T13:55:00Z"
    }
  ]
}
```