# Staff Management API (Section 2)

**Owner:** Oniwon Faith (Even #2)  
**Base URL:** `/api/staff`  
**Authentication:** JWT Bearer token required for all endpoints.

## Overview

This module manages existing hospital staff records (doctors, nurses, administrators, lab technicians).

- Staff accounts are created through **Auth**: `POST /api/auth/register` (Admin only).
- Staff data is stored across:
  - `User` (email, role, account status)
  - `StaffProfile` (employee details, department, specialization, etc.)
- `:id` in staff routes refers to the **StaffProfile ID** (`staffProfile.id`).

## Endpoints

| Method | Endpoint | Description | Access |
|---|---|---|---|
| GET | `/api/staff` | List all medical staff with optional filters | Authenticated |
| GET | `/api/staff/:id` | Get a staff member by StaffProfile ID | Authenticated |
| PATCH | `/api/staff/:id` | Update staff role/specialty/account status (and related profile fields) | Admin |
| DELETE | `/api/staff/:id` | Deactivate/suspend a staff account | Admin |

---

## 1. Get All Staff

**GET** `/api/staff`  
**Access:** Authenticated (`Bearer <token>`)

### Query Parameters

| Param | Type | Required | Description |
|---|---|---|---|
| `role` | string | No | Filter by staff role. Allowed: `ADMIN`, `DOCTOR`, `NURSE`, `LAB_TECHNICIAN` (case-insensitive input, normalized to uppercase) |
| `specialty` | string | No | Filter by specialization (case-insensitive contains match) |
| `specialization` | string | No | Alias for `specialty` |

### Success Response (200)

```json
{
  "success": true,
  "message": "Staff retrieved successfully.",
  "data": [
    {
      "id": "staff-profile-uuid",
      "userId": "user-uuid",
      "employeeId": "EMP-001",
      "firstName": "Jane",
      "lastName": "Doe",
      "phone": "+2348012345678",
      "department": "Cardiology",
      "specialization": "Cardiology",
      "licenseNumber": "LIC-12345",
      "hiredAt": "2026-01-10T00:00:00.000Z",
      "createdAt": "2026-01-10T10:00:00.000Z",
      "updatedAt": "2026-01-10T10:00:00.000Z",
      "user": {
        "id": "user-uuid",
        "email": "jane.doe@hospital.com",
        "role": "DOCTOR",
        "isActive": true,
        "createdAt": "2026-01-10T10:00:00.000Z",
        "updatedAt": "2026-01-10T10:00:00.000Z"
      }
    }
  ]
}
```

### Error Responses

- `400` Invalid role filter
```json
{
  "success": false,
  "message": "Invalid role filter."
}
```
- `401` Missing/invalid/expired token
- `401` Authenticated user unavailable/inactive

### Example

```bash
curl "http://localhost:5000/api/staff?role=DOCTOR&specialty=cardio" \
  -H "Authorization: Bearer <TOKEN>"
```

---

## 2. Get Staff By ID

**GET** `/api/staff/:id`  
**Access:** Authenticated

### Path Parameters

| Param | Type | Required | Description |
|---|---|---|---|
| `id` | UUID string | Yes | **StaffProfile ID** |

### Success Response (200)

```json
{
  "success": true,
  "message": "Staff member retrieved successfully.",
  "data": {
    "id": "staff-profile-uuid",
    "userId": "user-uuid",
    "employeeId": "EMP-001",
    "firstName": "Jane",
    "lastName": "Doe",
    "phone": "+2348012345678",
    "department": "Cardiology",
    "specialization": "Cardiology",
    "licenseNumber": "LIC-12345",
    "hiredAt": "2026-01-10T00:00:00.000Z",
    "createdAt": "2026-01-10T10:00:00.000Z",
    "updatedAt": "2026-01-10T10:00:00.000Z",
    "user": {
      "id": "user-uuid",
      "email": "jane.doe@hospital.com",
      "role": "DOCTOR",
      "isActive": true,
      "createdAt": "2026-01-10T10:00:00.000Z",
      "updatedAt": "2026-01-10T10:00:00.000Z"
    }
  }
}
```

### Error Responses

- `401` Missing/invalid/expired token
- `404` Staff member not found
```json
{
  "success": false,
  "message": "Staff member not found."
}
```

### Example

```bash
curl http://localhost:5000/api/staff/<STAFF_PROFILE_ID> \
  -H "Authorization: Bearer <TOKEN>"
```

---

## 3. Update Staff

**PATCH** `/api/staff/:id`  
**Access:** Admin only

Updates staff account/profile details. At least one updatable field is required.

### Path Parameters

| Param | Type | Required | Description |
|---|---|---|---|
| `id` | UUID string | Yes | **StaffProfile ID** |

### Request Body

| Field | Type | Required | Notes |
|---|---|---|---|
| `role` | string | No | `ADMIN`, `DOCTOR`, `NURSE`, `LAB_TECHNICIAN` (updates `User.role`) |
| `specialization` | string | No | Updates `StaffProfile.specialization` |
| `specialty` | string | No | Alias for `specialization` |
| `isActive` | boolean | No | Account status (updates `User.isActive`) |
| `department` | string | No | Updates `StaffProfile.department` |
| `phone` | string | No | Updates `StaffProfile.phone` |
| `licenseNumber` | string | No | Updates `StaffProfile.licenseNumber` |

> At least one of the above fields must be provided.

### Example Request

```json
{
  "role": "DOCTOR",
  "specialization": "Cardiology",
  "department": "Cardiology",
  "isActive": true
}
```

### Success Response (200)

```json
{
  "success": true,
  "message": "Staff member updated successfully.",
  "data": {
    "id": "staff-profile-uuid",
    "userId": "user-uuid",
    "employeeId": "EMP-001",
    "firstName": "Jane",
    "lastName": "Doe",
    "phone": "+2348012345678",
    "department": "Cardiology",
    "specialization": "Cardiology",
    "licenseNumber": "LIC-12345",
    "hiredAt": "2026-01-10T00:00:00.000Z",
    "createdAt": "2026-01-10T10:00:00.000Z",
    "updatedAt": "2026-01-10T12:00:00.000Z",
    "user": {
      "id": "user-uuid",
      "email": "jane.doe@hospital.com",
      "role": "DOCTOR",
      "isActive": true,
      "createdAt": "2026-01-10T10:00:00.000Z",
      "updatedAt": "2026-01-10T12:00:00.000Z"
    }
  }
}
```

### Error Responses

- `400` Validation failed (invalid body / no fields provided)
```json
{
  "success": false,
  "message": "Validation failed.",
  "errors": [
    {
      "field": "",
      "message": "Provide at least one field to update."
    }
  ]
}
```
- `401` Missing/invalid/expired token
- `403` Authenticated but not Admin
- `404` Staff member not found
- `409` Duplicate unique field value

### Example

```bash
curl -X PATCH http://localhost:5000/api/staff/<STAFF_PROFILE_ID> \
  -H "Authorization: Bearer <ADMIN_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"specialization":"Cardiology","isActive":true}'
```

---

## 4. Deactivate / Suspend Staff

**DELETE** `/api/staff/:id`  
**Access:** Admin only

Soft-deactivates the staff account by setting `User.isActive = false`. The staff profile and historical records remain in the database.

### Path Parameters

| Param | Type | Required | Description |
|---|---|---|---|
| `id` | UUID string | Yes | **StaffProfile ID** |

### Success Response (200)

```json
{
  "success": true,
  "message": "Staff account deactivated successfully.",
  "data": {
    "id": "staff-profile-uuid",
    "userId": "user-uuid",
    "employeeId": "EMP-001",
    "firstName": "Jane",
    "lastName": "Doe",
    "phone": "+2348012345678",
    "department": "Cardiology",
    "specialization": "Cardiology",
    "licenseNumber": "LIC-12345",
    "hiredAt": "2026-01-10T00:00:00.000Z",
    "createdAt": "2026-01-10T10:00:00.000Z",
    "updatedAt": "2026-01-10T12:30:00.000Z",
    "user": {
      "id": "user-uuid",
      "email": "jane.doe@hospital.com",
      "role": "DOCTOR",
      "isActive": false,
      "createdAt": "2026-01-10T10:00:00.000Z",
      "updatedAt": "2026-01-10T12:30:00.000Z"
    }
  }
}
```

### Error Responses

- `401` Missing/invalid/expired token
- `403` Authenticated but not Admin
- `404` Staff member not found

### Example

```bash
curl -X DELETE http://localhost:5000/api/staff/<STAFF_PROFILE_ID> \
  -H "Authorization: Bearer <ADMIN_TOKEN>"
```

---

## Implementation Notes

- **ID used by routes:** `:id` is the `StaffProfile.id` (not `User.id`).
- **Soft delete:** DELETE does not remove records; it sets `user.isActive = false` to preserve references/history.
- **Auth dependency:** This module relies on Auth (Section 1) middleware for JWT authentication and role checks.
- **Validation:** PATCH body is validated with Zod (`src/Validations/staff-validation.js`).
- **Service layer:** Business logic and Prisma queries live in `src/services/staff-service.js`.

## Related Files

- `src/routes/staff-routes.js`
- `src/controllers/staff-controller.js`
- `src/services/staff-service.js`
- `src/Validations/staff-validation.js`
- `src/middlewares/auth-middleware.js`
- `src/middlewares/role-middleware.js`
- `src/middlewares/validation-middleware.js`
- `prisma/schema.prisma` (`User`, `StaffProfile`)
