/**
 * Section 6: Medical Records & Consultations
 * Base URLs: /api/patients/:id/records, /api/records/:recordId
 * Owner: Oniwon Faith (Even #6)
 */

import express from 'express';
import * as recordController from '../controllers/record-controller.js';
import authenticate from '../middlewares/auth-middleware.js';
import authorizeRoles from '../middlewares/role-middleware.js';
import validate from '../middlewares/validation-middleware.js';
import { createRecordSchema, updateRecordSchema } from '../Validations/record-validation.js';

// Mounted at /api/patients/:id/records
const patientRecordsRouter = express.Router({ mergeParams: true });

// POST / - Create a consultation record with SOAP notes (Doctor)
patientRecordsRouter.post(
  '/',
  authenticate,
  authorizeRoles('DOCTOR'),
  validate(createRecordSchema),
  recordController.createRecord,
);

// GET / - Retrieve a patient's medical history and consultation records (Doctor, Nurse, Patient Owner)
patientRecordsRouter.get(
  '/',
  authenticate,
  authorizeRoles('DOCTOR', 'NURSE', 'PATIENT'),
  recordController.getPatientRecords,
);

// Mounted at /api/records
const recordRouter = express.Router();

// GET /:recordId - Retrieve details of a specific medical record (Doctor, Nurse, Patient Owner)
recordRouter.get(
  '/:recordId',
  authenticate,
  authorizeRoles('DOCTOR', 'NURSE', 'PATIENT'),
  recordController.getRecordById,
);

// PATCH /:recordId - Update consultation notes or add follow-up remarks (Doctor)
recordRouter.patch(
  '/:recordId',
  authenticate,
  authorizeRoles('DOCTOR'),
  validate(updateRecordSchema),
  recordController.updateRecord,
);

export { patientRecordsRouter, recordRouter };
