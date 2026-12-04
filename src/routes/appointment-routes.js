/**
 * Section 4: Appointment Management
 * Base URL: /api/appointments
 * Owner: Oniwon Faith (Even #4)
 */

import express from 'express';
import * as appointmentController from '../controllers/appointment-controller.js';
import authenticate from '../middlewares/auth-middleware.js';
import authorizeRoles from '../middlewares/role-middleware.js';
import validate from '../middlewares/validation-middleware.js';
import {
  createAppointmentSchema,
  rescheduleAppointmentSchema,
  cancelAppointmentSchema,
} from '../Validations/appointment-validation.js';

const router = express.Router();

// POST / - Book an appointment with a doctor (Patient, Nurse, Admin)
router.post(
  '/',
  authenticate,
  authorizeRoles('PATIENT', 'NURSE', 'ADMIN'),
  validate(createAppointmentSchema),
  appointmentController.createAppointment,
);

// GET / - Retrieve appointments with filters (date, doctor, patient, status) (Patient, Staff)
router.get('/', authenticate, appointmentController.getAppointments);

// GET /:id - Retrieve details of a specific appointment (Patient Owner, Nurse, Doctor, Admin)
router.get(
  '/:id',
  authenticate,
  authorizeRoles('PATIENT', 'NURSE', 'DOCTOR', 'ADMIN'),
  appointmentController.getAppointmentById,
);

// PATCH /:id/reschedule - Reschedule an existing appointment (Patient Owner, Nurse, Admin)
router.patch(
  '/:id/reschedule',
  authenticate,
  authorizeRoles('PATIENT', 'NURSE', 'ADMIN'),
  validate(rescheduleAppointmentSchema),
  appointmentController.rescheduleAppointment,
);

// PATCH /:id/cancel - Cancel an appointment with a cancellation reason (Patient Owner, Nurse, Doctor, Admin)
router.patch(
  '/:id/cancel',
  authenticate,
  authorizeRoles('PATIENT', 'NURSE', 'DOCTOR', 'ADMIN'),
  validate(cancelAppointmentSchema),
  appointmentController.cancelAppointment,
);

export default router;
