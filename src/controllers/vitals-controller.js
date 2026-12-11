import {
  recordVitals as recordVitalsService,
  getPatientVitals as getPatientVitalsService,
  updateVital as updateVitalService,
} from '../services/vitals-service.js';

import { getPatientById as getPatientByIdService } from '../services/patient-service.js';

// POST /api/patients/:id/vitals
// Record patient vital signs
export const recordVitals = async (req, res, next) => {
  try {
    const vital = await recordVitalsService(
      req.params.id,
      req.user.id,
      req.body,
    );

    return res.status(201).json({
      success: true,
      message: 'Patient vital signs recorded successfully.',
      data: vital,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/patients/:id/vitals
// Retrieve patient's chronological vital signs history
export const getPatientVitals = async (req, res, next) => {
  try {
    const patient = await getPatientByIdService(req.params.id);

    const isPatientOwner =
      req.user.role === 'PATIENT' &&
      req.user.id === patient.userId;

    const hasStaffAccess = [
      'NURSE',
      'DOCTOR',
    ].includes(req.user.role);

    if (!isPatientOwner && !hasStaffAccess) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to view these vital signs.',
      });
    }

    const vitals = await getPatientVitalsService(req.params.id);

    return res.status(200).json({
      success: true,
      message: 'Patient vital signs retrieved successfully.',
      data: vitals,
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/vitals/:vitalId
// Correct an existing vital signs record
export const updateVital = async (req, res, next) => {
  try {
    const vital = await updateVitalService(
      req.params.vitalId,
      req.body,
    );

    return res.status(200).json({
      success: true,
      message: 'Vital signs updated successfully.',
      data: vital,
    });
  } catch (error) {
    next(error);
  }
};