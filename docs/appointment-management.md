# Appointment Management API (Section 4)

**Owner:** Oniwon Faith (Even #4)  
**Base URL:** `/api/appointments`  
**Authentication:** JWT Bearer token required for all endpoints.

## Overview

This module handles appointment booking, listing/filtering, viewing, rescheduling, and cancellation.

- Patients can book/view/reschedule/cancel their own appointments (ownership enforced).
- Staff/Admin can manage appointments according to route permissions.
- Appointment records are stored in the `Appointment` model (Prisma).

## Endpoints

| Method | Endpoint | Description | Access |
|---|---|---|---|
| POST | `/api/appointments` | Book an appointment with a doctor | Patient, Nurse, Admin |
| GET | `/api/appointments` | List appointments with filters | Authenticated (patients see own; staff see all/filtered) |
| GET | `/api/appointments/:id` | Get appointment details | Patient Owner, Nurse, Doctor, Admin |
| PATCH | `/api/appointments/:id/reschedule` | Reschedule appointment | Patient Owner, Nurse, Admin |
| PATCH | `/api/appointments/:id/cancel` | Cancel appointment | Patient Owner, Nurse, Doctor, Admin |

---

## Testing with Postman

### Setup
- **Base URL:** `http://localhost:5000`
- Make sure DB is running, migrations are applied, and server is started (`npm run dev`).
- In Postman, use **Authorization → Bearer Token** with a valid token.

### Step 1: Get tokens
**Admin login**
- `POST {{baseUrl}}/api/auth/login`
- Body (raw JSON):
```json
{
  "email": "admin@test.com",
  "password": "Admin123!"
}
```
Save `data.token` as `adminToken`.

**Patient login/signup** (patient can book their own appointment)
- `POST {{baseUrl}}/api/auth/patient-signup` or `/api/auth/login`
- Save `data.token` as `patientToken`.

### Step 2: Get a Doctor ID (StaffProfile ID)
- `GET {{baseUrl}}/api/staff?role=DOCTOR`
- Auth: Bearer `{{adminToken}}`
- Copy the doctor’s `id` (StaffProfile ID) as `doctorId`.

---

## 1) Book Appointment

**POST** `/api/appointments`  
**Access:** Patient, Nurse, Admin

### Request Body
| Field | Type | Required | Notes |
|---|---|---|---|
| `patientId` | UUID | Conditional | Required for Nurse/Admin. Optional for Patient (inferred from logged-in patient profile) |
| `doctorId` | UUID | Yes | StaffProfile ID of a DOCTOR |
| `nurseId` | UUID | No | StaffProfile ID of a NURSE |
| `scheduledAt` | ISO datetime | Yes | Must be a valid future datetime |
| `durationMinutes` | number | No | 5-480, default 30 |
| `reason` | string | Yes | Minimum 3 chars |
| `notes` | string | No | Optional notes |
| `status` | string | No | `REQUESTED,SCHEDULED,CONFIRMED,COMPLETED,CANCELLED,NO_SHOW` (default `REQUESTED`) |

### Postman Example (Patient booking own appointment)
- `POST {{baseUrl}}/api/appointments`
- Auth: Bearer `{{patientToken}}`
- Body:
```json
{
  "doctorId": "<DOCTOR_STAFF_PROFILE_ID>",
  "scheduledAt": "2026-12-20T10:00:00.000Z",
  "reason": "General checkup",
  "notes": "First visit"
}
```

### Success (201)
Returns created appointment with `patient`, `doctor`, `nurse`, and `createdBy` details.

---

## 2) List Appointments

**GET** `/api/appointments`  
**Access:** Authenticated (patients are scoped to their own appointments)

### Query Params
| Param | Type | Description |
|---|---|---|
| `date` | `YYYY-MM-DD` | Filter by appointment date (UTC day range) |
| `doctor` | UUID | Filter by doctor StaffProfile ID |
| `patient` | UUID | Filter by patient profile ID (staff/admin use) |
| `status` | string | `REQUESTED,SCHEDULED,CONFIRMED,COMPLETED,CANCELLED,NO_SHOW` |
| `page` | number | Default 1 |
| `limit` | number | Default 20, max 100 |

### Postman Example
- `GET {{baseUrl}}/api/appointments?status=REQUESTED&page=1&limit=20`
- Auth: Bearer token

---

## 3) Get Appointment by ID

**GET** `/api/appointments/:id`  
**Access:** Patient Owner, Nurse, Doctor, Admin

### Postman Example
- `GET {{baseUrl}}/api/appointments/{{appointmentId}}`
- Auth: Bearer token

### Expected
- `200` if found and authorized
- `403` if patient tries to access another patient’s appointment
- `404` if not found

---

## 4) Reschedule Appointment

**PATCH** `/api/appointments/:id/reschedule`  
**Access:** Patient Owner, Nurse, Admin

### Body
| Field | Type | Required | Notes |
|---|---|---|---|
| `scheduledAt` | ISO datetime | Yes | Must be future datetime |
| `durationMinutes` | number | No | 5-480 |
| `reason` | string | No | Optional reason/update note |

### Postman Example
- `PATCH {{baseUrl}}/api/appointments/{{appointmentId}}/reschedule`
- Auth: Bearer token
- Body:
```json
{
  "scheduledAt": "2026-12-21T11:30:00.000Z",
  "reason": "Rescheduled by patient"
}
```

### Notes
- On reschedule, status becomes `SCHEDULED` and `cancellationReason` is cleared.
- Cannot reschedule `CANCELLED`, `COMPLETED`, or `NO_SHOW` appointments.

---

## 5) Cancel Appointment

**PATCH** `/api/appointments/:id/cancel`  
**Access:** Patient Owner, Nurse, Doctor, Admin

### Body
| Field | Type | Required | Notes |
|---|---|---|---|
| `cancellationReason` | string | Yes | Minimum 3 chars |

### Postman Example
- `PATCH {{baseUrl}}/api/appointments/{{appointmentId}}/cancel`
- Auth: Bearer token
- Body:
```json
{
  "cancellationReason": "No longer needed"
}
```

### Notes
- Sets status to `CANCELLED` and stores `cancellationReason`.
- Already cancelled appointments return `400`.
- Completed appointments cannot be cancelled (`400`).

## Common Errors
- `401` Missing/invalid token
- `403` Role not allowed or patient accessing another patient’s appointment
- `400` Validation errors / invalid status/date / invalid state transition
- `404` Appointment/doctor/patient/nurse not found

## Related Files
- `src/routes/appointment-routes.js`
- `src/controllers/appointment-controller.js`
- `src/services/appointment-service.js`
- `src/Validations/appointment-validation.js`
- `prisma/schema.prisma` (`Appointment`, `AppointmentStatus`)
