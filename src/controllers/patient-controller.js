import {
  createPatient as createPatientService,
  listPatients,
  getPatientById as getPatientByIdService,
  updatePatient as updatePatientService,
  updatePatientStatus as updatePatientStatusService,
} from '../services/patient-service.js';

import { listPatientsSchema } from '../Validations/patient-validation.js';

// Register a walk-in patient
export const createPatient = async (req, res, next) => {
  try {
    const patient = await createPatientService(req.body);

    return res.status(201).json({
      success: true,
      message: 'Patient registered successfully. Account password setup is pending.',
      data: patient,
    });
  } catch (error) {
    next(error);
  }
};

// Retrieve searchable and paginated patients
export const getPatients = async (req, res, next) => {
  try {
    const validation = listPatientsSchema.safeParse(req.query);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: 'Invalid search or pagination parameters.',
        errors: validation.error.issues,
      });
    }

    const result = await listPatients(validation.data);

    return res.status(200).json({
      success: true,
      message: 'Patients retrieved successfully.',
      data: result.patients,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

// Retrieve one patient
export const getPatientById = async (req, res, next) => {
  try {
    const patient = await getPatientByIdService(req.params.id);

    const isPatientOwner =
      req.user.role === 'PATIENT' &&
      req.user.id === patient.userId;

    const hasStaffAccess = [
      'NURSE',
      'DOCTOR',
      'ADMIN',
    ].includes(req.user.role);

    if (!isPatientOwner && !hasStaffAccess) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to view this patient.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Patient retrieved successfully.',
      data: patient,
    });
  } catch (error) {
    next(error);
  }
};

// Update patient information
export const updatePatient = async (req, res, next) => {
  try {
    const patient = await getPatientByIdService(req.params.id);

    const isPatientOwner =
      req.user.role === 'PATIENT' &&
      req.user.id === patient.userId;

    const hasStaffAccess = [
      'NURSE',
      'DOCTOR',
      'ADMIN',
    ].includes(req.user.role);

    if (!isPatientOwner && !hasStaffAccess) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to update this patient.',
      });
    }

    // Patients can only update their own contact and emergency details.
    if (isPatientOwner) {
      const allowedFields = [
        'phone',
        'address',
        'allergies',
        'emergencyContactName',
        'emergencyContactPhone',
      ];

      const attemptedFields = Object.keys(req.body);

      const hasRestrictedFields = attemptedFields.some(
        (field) => !allowedFields.includes(field),
      );

      if (hasRestrictedFields) {
        return res.status(403).json({
          success: false,
          message: 'You can only update your contact, allergy, and emergency contact information.',
        });
      }
    }

    const updatedPatient = await updatePatientService(
      req.params.id,
      req.body,
    );

    return res.status(200).json({
      success: true,
      message: 'Patient information updated successfully.',
      data: updatedPatient,
    });
  } catch (error) {
    next(error);
  }
};

// Update patient hospital workflow status
export const updatePatientStatus = async (req, res, next) => {
  try {
    const patient = await updatePatientStatusService(
      req.params.id,
      req.body.status,
    );

    return res.status(200).json({
      success: true,
      message: 'Patient status updated successfully.',
      data: patient,
    });
  } catch (error) {
    next(error);
  }
};