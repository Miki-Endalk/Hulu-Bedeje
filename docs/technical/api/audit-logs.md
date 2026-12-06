# Audit Logs API (`/api/v1/audit-logs`)

Administrative compliance tracking.

---

### **1. View Administrative Audit Logs**
`GET /api/v1/audit-logs`  
![GET](https://img.shields.io/badge/GET-2196F3?style=flat&labelColor=000)

**Auth:** `administrator`  
**Purpose:** Retrieve audit trails for administrative actions, KYC decisions, and status overrides.

#### Query Parameters
`?action=APPROVE_KYC|REJECT_KYC|ASSIGN_BOOKING&entityType=kyc|booking&limit=50`

#### Response — 200 OK
```json
{
  "success": true,
  "data": [
    {
      "id": "log_00192",
      "userId": "usr_admin_01",
      "action": "APPROVE_KYC",
      "entityType": "kyc_applications",
      "entityId": "8f1a234b-c901-4472-8812-32a890e712cd",
      "previousValue": "pending",
      "newValue": "approved",
      "createdAt": "2026-11-07T15:00:00Z"
    }
  ]
}
```