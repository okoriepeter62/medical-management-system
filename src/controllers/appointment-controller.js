/**
 * Section 4: Appointment Management
 * Base URL: /api/appointments
 * Owner: Oniwon Faith (Even #4)
 */

import * as appointmentService from '../services/appointment-service.js';

// POST /api/appointments (Patient, Nurse, Admin)
export const createAppointment = async (req, res, next) => {
  try {
    const appointment = await appointmentService.createAppointment(req.body, req.user);

    return res.status(201).json({
      success: true,
      message: 'Appointment booked successfully.',
      data: appointment,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/appointments (Patient, Staff) - filters: date, doctor, patient, status
export const getAppointments = async (req, res, next) => {
  try {
    const result = await appointmentService.listAppointments(req.query, req.user);

    return res.status(200).json({
      success: true,
      message: 'Appointments retrieved successfully.',
      data: result.appointments,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/appointments/:id (Patient Owner, Nurse, Doctor, Admin)
export const getAppointmentById = async (req, res, next) => {
  try {
    const appointment = await appointmentService.getAppointmentById(req.params.id, req.user);

    return res.status(200).json({
      success: true,
      message: 'Appointment retrieved successfully.',
      data: appointment,
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/appointments/:id/reschedule (Patient Owner, Nurse, Admin)
export const rescheduleAppointment = async (req, res, next) => {
  try {
    const appointment = await appointmentService.rescheduleAppointment(req.params.id, req.body, req.user);

    return res.status(200).json({
      success: true,
      message: 'Appointment rescheduled successfully.',
      data: appointment,
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/appointments/:id/cancel (Patient Owner, Nurse, Doctor, Admin)
export const cancelAppointment = async (req, res, next) => {
  try {
    const appointment = await appointmentService.cancelAppointment(req.params.id, req.body, req.user);

    return res.status(200).json({
      success: true,
      message: 'Appointment cancelled successfully.',
      data: appointment,
    });
  } catch (error) {
    next(error);
  }
};
