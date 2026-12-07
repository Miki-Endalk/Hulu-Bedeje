# Notifications API (`/api/v1/notifications`)

In-app alerts for booking status updates, dispatch assignments, and verification changes.

---

### **1. Get My Notifications**
`GET /api/v1/notifications`  
![GET](https://img.shields.io/badge/GET-2196F3?style=flat&labelColor=000)

**Auth:** Authenticated user  
**Purpose:** Retrieve personal notifications.

#### Query Parameters
`?isRead=false&limit=20`

#### Response — 200 OK
```json
{
  "success": true,
  "data": [
    {
      "id": "notif_091",
      "type": "BOOKING_ACCEPTED",
      "title": "Artisan Accepted Job",
      "message": "Abebe Kebede has accepted your plumbing request for Nov 15.",
      "isRead": false,
      "createdAt": "2026-11-14T09:20:00Z"
    }
  ]
}
```

---

### **2. Mark Notification as Read**
`PATCH /api/v1/notifications/:id/read`  
![PATCH](https://img.shields.io/badge/PATCH-FFC107?style=flat&labelColor=000)

**Auth:** Notification owner  
**Purpose:** Dismiss an unread notification.

#### Response — 200 OK
```json
{
  "success": true,
  "message": "Notification marked as read"
}
```

### **3. Mark All Notifications as Read**
`PATCH /api/v1/notifications/read-all`  
![PATCH](https://img.shields.io/badge/PATCH-FFC107?style=flat&labelColor=000)

**Auth:** Notification owner  
**Purpose:** Mark all unread notifications belonging to the signed-in user as read in one request.

#### Response — 200 OK
```json
{
  "success": true,
  "message": "All notifications marked as read",
  "data": {
    "updatedCount": 5
  }
}
```