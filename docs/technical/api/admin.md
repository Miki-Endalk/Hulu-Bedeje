# Admin API (`/api/v1/admin`)

Administrative operations: user moderation, KYC vetting, artisan dispatch, dispute resolution, and system stats.

---

### **1. List Pending KYC Submissions**
`GET /api/v1/admin/kyc`  
![GET](https://img.shields.io/badge/GET-2196F3?style=flat&labelColor=000)

**Auth:** `administrator`  
**Purpose:** Fetch artisan applications awaiting review.

#### Query Parameters
`?status=pending&page=1&limit=20`

#### Response — 200 OK
```json
{
  "success": true,
  "data": [
    {
      "applicationId": "8f1a234b-c901-4472-8812-32a890e712cd",
      "artisanId": "c1a94e82-62b1-419a-9e10-1845bb2901cd",
      "name": "Abebe Kebede",
      "nationalIdNumber": "ETH-10293847",
      "category": "Plumbing",
      "status": "pending"
    }
  ]
}
```

---

### **2. Get KYC Application Details by ID**
`GET /api/v1/admin/kyc/:id`  
![GET](https://img.shields.io/badge/GET-2196F3?style=flat&labelColor=000)
**Auth:** `administrator`  
**Purpose:** Fetch the full verification dossier of an artisan applicant, including all uploaded document URLs, national ID number, and trade profile for manual compliance review.
#### Path Parameters
* `id`: The UUID of the KYC application.
#### Validations & Security Rules (FR-72)
* **Strict Admin Access:** Only authenticated users with `role = 'administrator'` can access this endpoint. Normal customers or other artisans receive **403 Forbidden**.
* If no application exists with the given ID, returns **404 Not Found**.
#### Response — 200 OK
```json
{
  "success": true,
  "data": {
    "applicationId": "8f1a234b-c901-4472-8812-32a890e712cd",
    "artisanId": "c1a94e82-62b1-419a-9e10-1845bb2901cd",
    "applicant": {
      "userId": "usr_98a7sd8f7a6sd",
      "fullName": "Abebe Kebede",
      "email": "abebe@example.com",
      "phone": "+251911223344"
    },
    "serviceProfile": {
      "category": {
        "id": "7b8311d9-c081-42e5-b1a9-3d1fa82cf914",
        "name": "Plumbing"
      },
      "experienceYears": 4,
      "serviceArea": "Bole, Kirkos",
      "bio": "Specialized in emergency plumbing, drain clearance, and water pipe installations."
    },
    "nationalIdNumber": "ETH-10293847",
    "documents": {
      "idCardFrontUrl": "https://storage.hulubedeje.com/kyc/id_front_abebe.jpg",
      "idCardBackUrl": "https://storage.hulubedeje.com/kyc/id_back_abebe.jpg",
      "residentialDocumentUrl": "https://storage.hulubedeje.com/kyc/residence_abebe.pdf",
      "certificateUrl": "https://storage.hulubedeje.com/kyc/tvet_license_abebe.pdf"
    },
    "status": "pending",
    "rejectionReason": null,
    "reviewedBy": null,
    "submittedAt": "2026-11-07T14:30:00Z",
    "reviewedAt": null
  }
}
```
---

### **3. Approve KYC Application**
`PATCH /api/v1/admin/kyc/:id/approve`  
![PATCH](https://img.shields.io/badge/PATCH-FFC107?style=flat&labelColor=000)

**Auth:** `administrator`  
**Purpose:** Approve applicant: sets `is_verified = TRUE` and promotes user role to `'artisan'`.

#### Response — 200 OK
```json
{
  "success": true,
  "message": "Artisan approved and activated successfully"
}
```

---

### **4. Reject KYC Application**
`PATCH /api/v1/admin/kyc/:id/reject`  
![PATCH](https://img.shields.io/badge/PATCH-FFC107?style=flat&labelColor=000)

**Auth:** `administrator`  
**Purpose:** Reject an applicant with required feedback.

#### Request Body
```json
{
  "rejectionReason": "National ID photo is illegible. Please submit a clearer scan."
}
```

#### Response — 200 OK
```json
{
  "success": true,
  "message": "Application rejected with reason"
}
```

---

### **5. Admin Booking Assignment Queue**
`GET /api/v1/admin/bookings`  
![GET](https://img.shields.io/badge/GET-2196F3?style=flat&labelColor=000)
**Auth:** `administrator`  
**Purpose:** View all customer bookings needing artisan dispatch.
#### Query Parameters
`?status=REQUESTED&categoryId=&subCity=&page=1&limit=20`
#### Response — 200 OK
```json
{
  "success": true,
  "data": [
    {
      "bookingId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
      "customerName": "Sara Tadesse",
      "category": "Plumbing",
      "description": "Kitchen sink pipe is leaking severely.",
      "subCity": "Bole",
      "neighborhood": "Woreda 03 / Rwanda",
      "scheduledDate": "2026-11-15",
      "scheduledTime": "14:00",
      "status": "REQUESTED"
    }
  ]
}
```
---

### **6. Assign Artisan to Booking**
`PATCH /api/v1/admin/bookings/:id/assign`  
![PATCH](https://img.shields.io/badge/PATCH-FFC107?style=flat&labelColor=000)

**Auth:** `administrator`  
**Purpose:** Assign an eligible, verified artisan to an incoming booking.

#### Request Body
```json
{
  "artisanId": "c1a94e82-62b1-419a-9e10-1845bb2901cd"
}
```

#### Validations (BR-01, BR-02, BR-03)
* Artisan must be verified.
* Artisan category must match booking category.
* Status transitions from `REQUESTED` $\rightarrow$ `ASSIGNED`.

#### Response — 200 OK
```json
{
  "success": true,
  "message": "Artisan assigned successfully"
}
```

---

### **7. Resolve Dispute**
`PATCH /api/v1/admin/disputes/:id/resolve`  
![PATCH](https://img.shields.io/badge/PATCH-FFC107?style=flat&labelColor=000)

**Auth:** `administrator`  
**Purpose:** Record official decision on a disputed booking.

#### Request Body
```json
{
  "decision": "fee_waived",
  "notes": "Artisan agreed to fix the leak at no additional charge."
}
```

#### Response — 200 OK
```json
{
  "success": true,
  "message": "Dispute resolved successfully"
}
```

---

### **8. Get Operational Statistics**
`GET /api/v1/admin/metrics`  
![GET](https://img.shields.io/badge/GET-2196F3?style=flat&labelColor=000)

**Auth:** `administrator`  
**Purpose:** Retrieve platform metrics for dashboard widgets (FR-67).

#### Response — 200 OK
```json
{
  "success": true,
  "data": {
    "users": {
      "totalCustomers": 142,
      "totalArtisans": 28,
      "verifiedArtisans": 19,
      "pendingKYC": 9
    },
    "bookings": {
      "totalBookings": 85,
      "requested": 12,
      "inProgress": 8,
      "completed": 55,
      "disputed": 3
    },
    "settlements": {
      "totalSettledCount": 55,
      "totalVolumeETB": 68400.00
    }
  }
}
```