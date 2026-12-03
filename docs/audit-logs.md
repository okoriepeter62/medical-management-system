# Audit Logs & System Accountability API (Section 10)

**Owner:** Oniwon Faith (Even #10)  
**Base URL:** `/api/audit-logs`  
**Authentication:** JWT Bearer token required. **Admin only**.

## Overview

This module provides audit log retrieval for sensitive system activity. Each audit log records who performed an action, what resource was affected, when it happened, and request/context metadata.

## Endpoint

| Method | Endpoint | Description | Access |
|---|---|---|---|
| GET | `/api/audit-logs` | Retrieve audit logs with filters and pagination | Admin |

---

## GET /api/audit-logs

### Query Parameters

| Param | Type | Required | Description |
|---|---|---|---|
| `userId` | UUID string | No | Filter by actor user ID |
| `action` | string | No | Filter by action (case-insensitive contains match, e.g. `READ`, `UPDATE`) |
| `resource` | string | No | Filter by resource (case-insensitive contains match, e.g. `staff`, `patient`) |
| `resourceId` | string | No | Filter by affected resource ID |
| `from` | ISO date string | No | Return logs created at/after this timestamp |
| `to` | ISO date string | No | Return logs created at/before this timestamp |
| `page` | number | No | Page number (default `1`) |
| `limit` | number | No | Items per page (default `20`, max `100`) |

### Success Response (200)

```json
{
  "success": true,
  "message": "Audit logs retrieved successfully.",
  "data": [
    {
      "id": "uuid",
      "userId": "user-uuid",
      "action": "READ",
      "resource": "staff",
      "resourceId": "staff-profile-uuid",
      "description": "Admin viewed staff record",
      "ipAddress": "127.0.0.1",
      "userAgent": "Mozilla/5.0 ...",
      "metadata": {
        "method": "GET",
        "path": "/api/staff/<id>",
        "statusCode": 200
      },
      "createdAt": "2026-12-03T16:41:12.661Z",
      "user": {
        "id": "user-uuid",
        "email": "admin@test.com",
        "role": "ADMIN",
        "isActive": true
      }
    }
  ],
  "pagination": {
    "total": 1,
    "page": 1,
    "limit": 20,
    "totalPages": 1
  }
}
```

### Error Responses

- `401` Missing/invalid/expired token
- `403` Authenticated but not Admin
- `400` Invalid date filter (`from`/`to`)

## Testing with Postman

### Setup
- **Base URL:** `http://localhost:5000`
- Create an environment variable (optional): `baseUrl = http://localhost:5000`
- Start the server (`npm run dev`) and ensure DB/migrations are ready.

### Step 1: Login as Admin (required)
1. Create a request: `POST {{baseUrl}}/api/auth/login` (or `POST http://localhost:5000/api/auth/login`)
2. **Body** tab → **raw** → **JSON**:
   ```json
   {
     "email": "admin@test.com",
     "password": "Admin123!"
   }
   ```
3. Send the request.
4. Copy `data.token` from the response and save it as `adminToken` in Postman environment (or keep it handy).

### Step 2: Call the endpoint
1. Create a request: `GET {{baseUrl}}/api/audit-logs`
2. **Authorization** tab:
   - **Type:** `Bearer Token`
   - **Token:** `{{adminToken}}` (or paste the token)
3. Optional query params (use **Params** tab):
   - `resource = staff`
   - `page = 1`
   - `limit = 10`
4. Send the request.

### Example request URL
```text
http://localhost:5000/api/audit-logs?resource=staff&page=1&limit=10
```

### Expected results
- With a valid admin token: **200 OK** with `{ success, message, data: [...], pagination }`.
- Without a token: **401** `{ "success": false, "message": "Authentication required..." }`.
- With a non-admin token: **403** `{ "success": false, "message": "You do not have permission..." }`.
- With invalid `from`/`to` format: **400** `{ "success": false, "message": "Invalid \"from\" date." }` (or similar).

### Quick checklist
- Use `Bearer Token` auth (not Basic Auth).
- Use an **ADMIN** account token.
- If you get `403`, log in again as an admin and refresh the token.

## Audit Logging Utilities (for other modules)

### Service
`src/services/audit-log-service.js`
- `createAuditLog({ userId, action, resource, resourceId, description, ipAddress, userAgent, metadata })`
- `listAuditLogs({ userId, action, resource, resourceId, from, to, page, limit })`

### Middleware
`src/middlewares/audit-middleware.js` exports `auditLog(...)`.

Example usage in a route:

```js
import { auditLog } from '../middlewares/audit-middleware.js';

router.get(
  '/:id',
  authenticate,
  auditLog({ action: 'READ', resource: 'patient', getResourceId: (req) => req.params.id }),
  controller.getPatientById,
);
```

The middleware logs after response finish and does not fail the main request if audit writing fails.

## Related Files

- `src/routes/audit-log-routes.js`
- `src/controllers/audit-log-controller.js`
- `src/services/audit-log-service.js`
- `src/middlewares/audit-middleware.js`
- `prisma/schema.prisma` (`AuditLog`, `User`)
