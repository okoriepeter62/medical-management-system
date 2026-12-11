/**
 * Section 5: Triage & Vital Signs Management
 * Base URLs: /api/patients/:id/vitals, /api/vitals
 * Owner: Okorie Peter Chinecherem (#5)
 */

import express from 'express';

import * as vitalsController from '../controllers/vitals-controller.js';

import authenticate from '../middlewares/auth-middleware.js';
import authorizeRoles from '../middlewares/role-middleware.js';
import validate from '../middlewares/validation-middleware.js';

import {
  recordVitalsSchema,
  updateVitalsSchema,
} from '../Validations/vitals-validation.js';

// Mounted at /api/patients/:id/vitals
const patientVitalsRouter = express.Router({ mergeParams: true });

// All patient vital-sign routes require authentication.
patientVitalsRouter.use(authenticate);

// POST /api/patients/:id/vitals
// Record patient vital signs (Nurse, Doctor)
patientVitalsRouter.post(
  '/',
  authorizeRoles('NURSE', 'DOCTOR'),
  validate(recordVitalsSchema),
  vitalsController.recordVitals,
);

// GET /api/patients/:id/vitals
// Retrieve patient's chronological vital signs history
// (Nurse, Doctor, Patient Owner)
patientVitalsRouter.get(
  '/',
  vitalsController.getPatientVitals,
);

// Mounted at /api/vitals
const vitalRouter = express.Router();

// All individual vital-sign routes require authentication.
vitalRouter.use(authenticate);

// PATCH /api/vitals/:vitalId
// Correct an existing vital signs entry (Nurse, Doctor)
vitalRouter.patch(
  '/:vitalId',
  authorizeRoles('NURSE', 'DOCTOR'),
  validate(updateVitalsSchema),
  vitalsController.updateVital,
);

export { patientVitalsRouter, vitalRouter };