/**
 * Section 7B: Laboratory Management
 * Base URLs: /api/patients/:id/labs, /api/labs/:labId
 * Owner: Okorie Peter Chinecherem (#7)
 * File storage: Cloudinary
 */

import express from 'express';

import * as labController from '../controllers/lab-controller.js';

import authenticate from '../middlewares/auth-middleware.js';
import authorizeRoles from '../middlewares/role-middleware.js';
import validate from '../middlewares/validation-middleware.js';

import { uploadLabAttachment } from '../middlewares/upload-middleware.js';

import {
  requestLabSchema,
  updateLabResultSchema,
} from '../Validations/lab-validation.js';

// Routes for a patient's laboratory requests
const patientLabsRouter = express.Router({ mergeParams: true });

// All patient laboratory routes require authentication
patientLabsRouter.use(authenticate);

// POST / - Request a laboratory investigation (Doctor)
patientLabsRouter.post(
  '/',
  authorizeRoles('DOCTOR'),
  validate(requestLabSchema),
  labController.requestLab,
);

// GET / - Retrieve laboratory requests and results
patientLabsRouter.get(
  '/',
  authorizeRoles('DOCTOR', 'NURSE', 'PATIENT'),
  labController.getPatientLabs,
);

// Routes for individual laboratory requests
const labRouter = express.Router();

// PATCH /:labId - Submit or update laboratory results
labRouter.patch(
  '/:labId',
  authenticate,
  authorizeRoles('DOCTOR', 'NURSE', 'LAB_TECHNICIAN'),
  uploadLabAttachment,
  validate(updateLabResultSchema),
  labController.updateLabResult,
);

export { patientLabsRouter, labRouter };
