/**
 * Section 3: Patient Management
 * Base URL: /api/patients
 * Owner: Okorie Peter Chinecherem (#3)
 */

import express from 'express';

import * as patientController from '../controllers/patient-controller.js';

import authenticate from '../middlewares/auth-middleware.js';
import authorizeRoles from '../middlewares/role-middleware.js';
import validate from '../middlewares/validation-middleware.js';

import {
  createPatientSchema,
  updatePatientSchema,
  updatePatientStatusSchema,
} from '../Validations/patient-validation.js';

const router = express.Router();

// All patient routes require authentication.
router.use(authenticate);

// POST /api/patients
// Register a walk-in patient (Nurse, Admin)
router.post(
  '/',
  authorizeRoles('NURSE', 'ADMIN'),
  validate(createPatientSchema),
  patientController.createPatient,
);

// GET /api/patients
// Retrieve searchable and paginated patients (Nurse, Doctor, Admin)
router.get(
  '/',
  authorizeRoles('NURSE', 'DOCTOR', 'ADMIN'),
  patientController.getPatients,
);

// GET /api/patients/:id
// Retrieve patient details (Nurse, Doctor, Admin, Patient Owner)
router.get(
  '/:id',
  patientController.getPatientById,
);

// PATCH /api/patients/:id
// Update patient information (Nurse, Doctor, Admin, Patient Owner)
router.patch(
  '/:id',
  validate(updatePatientSchema),
  patientController.updatePatient,
);

// PATCH /api/patients/:id/status
// Update hospital workflow status (Nurse, Doctor)
router.patch(
  '/:id/status',
  authorizeRoles('NURSE', 'DOCTOR'),
  validate(updatePatientStatusSchema),
  patientController.updatePatientStatus,
);

export default router;