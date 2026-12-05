# Medical Records & Consultations API (Section 6)

**Owner:** Oniwon Faith (Even #6)  
**Base URLs:** `/api/patients/:id/records`, `/api/records/:recordId`  
**Authentication:** JWT Bearer token required.

## Overview

This module manages patient consultation records (symptoms, diagnosis, SOAP notes, treatment plan, follow-up notes).

- Records are linked to a **PatientProfile** and the **Doctor (StaffProfile)** who created them.
- Optional `appointmentId` can link a record to an appointment (must belong to the same patient).
- SOAP notes are supported (`subjective`, `objective`, `assessment`, `plan`).
- PATCH updates create a `MedicalRecordAmendment` entry for traceability.

## Endpoints

| Method | Endpoint | Description | Access |
|---|---|---|---|
| POST | `/api/patients/:id/records` | Create consultation record (SOAP/symptoms/diagnosis/treatment) | Doctor |
| GET | `/api/patients/:id/records` | List patient medical history/records | Doctor, Nurse, Patient Owner |
| GET | `/api/records/:recordId` | Get a specific medical record | Doctor, Nurse, Patient Owner |
| PATCH | `/api/records/:recordId` | Update notes / add follow-up remarks | Doctor |

> `:id` in patient routes is the **PatientProfile ID**. `:recordId` is the **MedicalRecord ID**.

---

## Testing with Postman

### Setup
- Base URL: `http://localhost:5000`
- Server running (`npm run dev`), DB connected, migrations applied.
- Use **Authorization → Bearer Token** in Postman.

### Get tokens
**Doctor token** (create via admin `/api/auth/register` if needed, then login):
```json
POST /api/auth/login
{
  "email": "dr.smith@test.com",
  "password": "Password123!"
}
```

**Patient token**:
```json
POST /api/auth/login
{
  "email": "mary.patient@test.com",
  "password": "Password123!"
}
```

---

## 1) Create Medical Record

**POST** `/api/patients/:id/records`  
**Access:** Doctor

### Body (JSON)
```json
{
  "symptoms": "Headache and fever for 2 days",
  "diagnosis": "Suspected malaria",
  "treatmentPlan": "Antimalarial medication and rest",
  "followUpDate": "2026-12-07T09:00:00.000Z",
  "soap": {
    "subjective": "Patient reports headache and fever",
    "objective": "Temp 38.5C, pulse 96",
    "assessment": "Suspected malaria",
    "plan": "Start antimalarial, return in 3 days"
  }
}
```

**Notes:**
- At least one of `symptoms`, `diagnosis`, `clinicalNotes`, `treatmentPlan`, or `soap` is required.
- `appointmentId` (UUID) is optional; if provided it must belong to the same patient.

### Expected (201)
Returns created record including `patient`, `doctor`, `appointment`, and parsed `soap`.

---

## 2) List Patient Records

**GET** `/api/patients/:id/records?page=1&limit=20`  
**Access:** Doctor, Nurse, Patient Owner

### Postman
- Method: `GET`
- URL: `http://localhost:5000/api/patients/<PATIENT_PROFILE_ID>/records`
- Auth: Bearer token (doctor/nurse/patient owner)

### Expected (200)
```json
{
  "success": true,
  "message": "Medical records retrieved successfully.",
  "data": [ /* records */ ],
  "pagination": { "total": 1, "page": 1, "limit": 20, "totalPages": 1 }
}
```

---

## 3) Get Record by ID

**GET** `/api/records/:recordId`  
**Access:** Doctor, Nurse, Patient Owner

### Postman
- Method: `GET`
- URL: `http://localhost:5000/api/records/<RECORD_ID>`
- Auth: Bearer token

Expected: `200` (or `403` if patient requests another patient’s record, `404` if not found).

---

## 4) Update Record / Add Follow-up Remarks

**PATCH** `/api/records/:recordId`  
**Access:** Doctor

### Body (JSON)
```json
{
  "followUpRemarks": "Patient improved after 2 days; continue medication",
  "amendmentReason": "Follow-up visit update"
}
```

You can also update fields directly:
```json
{
  "diagnosis": "Confirmed malaria",
  "treatmentPlan": "Continue ACT for 3 days",
  "clinicalNotes": "Patient responding to treatment"
}
```

**Notes:**
- At least one updatable field is required.
- Follow-up remarks are appended to `clinicalNotes` with a timestamp.
- An amendment record is saved (`MedicalRecordAmendment`) with previous/amended data.

### Expected (200)
Returns updated record.

---

## Common Errors
- `401` Missing/invalid token
- `403` Wrong role (e.g., patient trying to create) or patient accessing another patient's record
- `400` Validation error / invalid appointment/patient mismatch
- `404` Patient/record/appointment not found
- `409` Medical record already exists for the same appointment (appointment is unique per record)

## Related Files
- `src/routes/record-routes.js`
- `src/controllers/record-controller.js`
- `src/services/record-service.js`
- `src/Validations/record-validation.js`
- `prisma/schema.prisma` (`MedicalRecord`, `MedicalRecordAmendment`)
