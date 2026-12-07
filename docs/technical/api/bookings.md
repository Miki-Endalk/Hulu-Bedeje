# Bookings API (`/api/v1/bookings`)

Orchestrates the 9-stage booking lifecycle:  
`REQUESTED` $\rightarrow$ `ASSIGNED` $\rightarrow$ `ACCEPTED` $\rightarrow$ `EN_ROUTE` $\rightarrow$ `ARRIVED` $\rightarrow$ `IN_PROGRESS` $\rightarrow$ `COMPLETED` $\rightarrow$ `SETTLED` $\rightarrow$ `REVIEWED`.

---

### **1. Create a Booking Request**
`POST /api/v1/bookings`  
![POST](https://img.shields.io/badge/POST-4CAF50?style=flat&labelColor=000)

**Auth:** `customer`  
**Purpose:** Submit a service request (either directly to a preferred artisan or as an open request for admin assignment).

#### Request Body
```json
{
  "categoryId": "7b8311d9-c081-42e5-b1a9-3d1fa82cf914",
  "addressId": "3f9c4250-9831-4a3e-b812-70138402a3ef",
  "preferredArtisanId": "c1a94e82-62b1-419a-9e10-1845bb2901cd",
  "description": "Kitchen pipe leaking under sink.",
  "scheduledDate": "2026-11-15",
  "scheduledTime": "14:00"
}
```

#### Validations & Business Rules
* `categoryId`, `addressId`, `description`, `scheduledDate`, and `scheduledTime` are required.
* `addressId` must belong to the authenticated customer (`is_deleted = FALSE`).
* `scheduledDate` cannot be in the past.
* `preferredArtisanId` is **optional**:
  * **If provided:** The artisan must be verified (`is_verified = TRUE`), match `categoryId`, and be `available`. The booking starts as **`ASSIGNED`** with `artisan_id` set so the artisan can accept or decline.
  * **If omitted:** The booking starts as **`REQUESTED`** with `artisan_id = null` for an administrator to assign.

#### Response — 201 Created
```json
{
  "success": true,
  "message": "Booking request created successfully",
  "data": {
    "bookingId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    "status": "ASSIGNED",
    "scheduledDate": "2026-11-15",
    "scheduledTime": "14:00",
    "artisan": {
      "id": "c1a94e82-62b1-419a-9e10-1845bb2901cd",
      "name": "Abebe Kebede",
      "rating": 4.8
    }
  }
}
```
*(If `preferredArtisanId` was omitted, `"status"` is `"REQUESTED"` and `"artisan"` is `null`.)*

---

### **2. List Bookings**
`GET /api/v1/bookings`  
![GET](https://img.shields.io/badge/GET-2196F3?style=flat&labelColor=000)

**Auth:** `customer` OR `artisan`  
**Purpose:** Fetch current and historical bookings. Returns only rows where the user is customer or assigned artisan.

#### Response — 200 OK
```json
{
  "success": true,
  "data": [
    {
      "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
      "category": "Plumbing",
      "status": "ASSIGNED",
      "scheduledDate": "2026-11-15",
      "scheduledTime": "14:00",
      "address": {
        "subCity": "Bole",
        "neighborhood": "Woreda 03 / Rwanda"
      },
      "artisan": {
        "id": "c1a94e82-62b1-419a-9e10-1845bb2901cd",
        "name": "Abebe Kebede",
        "rating": 4.8
      }
    }
  ]
}
```
*(When `status` is required and no artisan is assinged yet, `"artisan": null`.)*

---

### **3. Get Booking Details by ID**
`GET /api/v1/bookings/:id`  
![GET](https://img.shields.io/badge/GET-2196F3?style=flat&labelColor=000)

**Auth:** Owner Customer, Assigned Artisan, or Administrator  
**Purpose:** View full booking status and address details.

#### Response — 200 OK
```json
{
  "success": true,
  "data": {
    "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    "category": "Plumbing",
    "status": "ACCEPTED",
    "description": "Kitchen pipe leaking under sink.",
    "scheduledDate": "2026-11-15",
    "scheduledTime": "14:00",
    "address": {
      "subCity": "Bole",
      "neighborhood": "Woreda 03 / Rwanda",
      "description": "House 412, behind Edna Mall"
    },
    "artisan": {
      "id": "c1a94e82-62b1-419a-9e10-1845bb2901cd",
      "name": "Abebe Kebede",
      "rating": 4.8
    }
  }
}
```

---

### **4. Artisan Accept or Decline Job**
`PATCH /api/v1/bookings/:id/respond`  
![PATCH](https://img.shields.io/badge/PATCH-FFC107?style=flat&labelColor=000)

**Auth:** Assigned `artisan`  
**Purpose:** Accept or reject an assigned booking.

#### Request Body
```json
{
  "action": "accept" 
}
```

#### Validations
* Current booking status must be `ASSIGNED`.
* `"accept"` transitions status to `ACCEPTED`.
* `"decline"` transitions status back to `REQUESTED`.

#### Response — 200 OK
```json
{
  "success": true,
  "message": "Booking accepted successfully",
  "data": {
    "status": "ACCEPTED"
  }
}
```

---

### **5. Update Booking Status**
`PATCH /api/v1/bookings/:id/status`  
![PATCH](https://img.shields.io/badge/PATCH-FFC107?style=flat&labelColor=000)

**Auth:** Assigned `artisan`  
**Purpose:** Update job progress sequentially (`EN_ROUTE` $\rightarrow$ `ARRIVED` $\rightarrow$ `IN_PROGRESS` $\rightarrow$ `COMPLETED`).

#### Request Body
```json
{
  "status": "IN_PROGRESS"
}
```

#### Error Handling (Invalid Transition)
If an artisan attempts an out-of-order transition, return **400 Bad Request**:
```json
{
  "success": false,
  "message": "Invalid status transition from ACCEPTED to COMPLETED",
  "code": "INVALID_BOOKING_STATE"
}
```

#### Response — 200 OK
```json
{
  "success": true,
  "message": "Status updated successfully",
  "data": {
    "status": "IN_PROGRESS"
  }
}
```

---

### **6. Cancel Booking**
`PATCH /api/v1/bookings/:id/cancel`  
![PATCH](https://img.shields.io/badge/PATCH-FFC107?style=flat&labelColor=000)

**Auth:** Owner Customer, Assigned Artisan, or Administrator  
**Purpose:** Cancel a booking before work begins.

#### Validations
* Only allowed when status is `REQUESTED` or `ACCEPTED`.
* If status is `IN_PROGRESS` or `COMPLETED`, returns **400 INVALID_BOOKING_STATE**.

#### Response — 200 OK
```json
{
  "success": true,
  "message": "Booking cancelled successfully"
}
```