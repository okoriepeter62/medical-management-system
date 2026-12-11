/**
 * Section 7A: Prescriptions
 * Base URL: /api/patients/:id/prescriptions
 * Owner: Okorie Peter Chinecherem (#7)
 */

import express from 'express';

import * as prescriptionController from '../controllers/prescription-controller.js';

import authenticate from '../middlewares/auth-middleware.js';
import authorizeRoles from '../middlewares/role-middleware.js';
import validate from '../middlewares/validation-middleware.js';

import {
  createPrescriptionSchema,
} from '../Validations/prescription-validation.js';

// Mounted at /api/patients/:id/prescriptions
const patientPrescriptionsRouter = express.Router({ mergeParams: true });

// All prescription routes require authentication.
patientPrescriptionsRouter.use(authenticate);

// POST / - Create a medication prescription (Doctor)
patientPrescriptionsRouter.post(
  '/',
  authorizeRoles('DOCTOR'),
  validate(createPrescriptionSchema),
  prescriptionController.createPrescription,
);

// GET / - Retrieve active and previous prescriptions
// Access: Doctor, Nurse, Patient Owner
patientPrescriptionsRouter.get(
  '/',
  authorizeRoles('DOCTOR', 'NURSE', 'PATIENT'),
  prescriptionController.getPatientPrescriptions,
);

export { patientPrescriptionsRouter };
