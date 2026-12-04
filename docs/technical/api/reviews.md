# Reviews API (`/api/v1/reviews`)

Post-service feedback and rating calculations.

---

### **1. Submit Customer Review**
`POST /api/v1/reviews`  
![POST](https://img.shields.io/badge/POST-4CAF50?style=flat&labelColor=000)

**Auth:** Booking `customer` only  
**Purpose:** Rate and review the technician.

#### Request Body
```json
{
  "bookingId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "rating": 5,
  "comment": "Punctual, polite, and fixed the leak quickly. Highly recommended!"
}
```

#### Validations & Business Rules (BR-04, FR-59)
* Booking must be in `SETTLED` status.
* `rating` must be an integer between 1 and 5.
* Duplicate review on the same booking returns **409 Conflict**.
* Updates the artisan's average `rating` and `review_count`.

#### Response — 201 Created
```json
{
  "success": true,
  "message": "Review submitted successfully",
  "data": {
    "reviewId": "rev_01283",
    "rating": 5,
    "comment": "Punctual, polite, and fixed the leak quickly. Highly recommended!"
  }
}
```

---

### **2. Get Artisan Reviews**
`GET /api/v1/reviews/artisan/:artisanId`  
![GET](https://img.shields.io/badge/GET-2196F3?style=flat&labelColor=000)

**Auth:** Public  
**Purpose:** Fetch reviews and ratings for an artisan's public profile.

#### Response — 200 OK
```json
{
  "success": true,
  "data": [
    {
      "id": "rev_01283",
      "customerName": "Sara T.",
      "rating": 5,
      "comment": "Punctual, polite, and fixed the leak quickly.",
      "createdAt": "2026-11-15T17:00:00Z"
    }
  ]
}
```