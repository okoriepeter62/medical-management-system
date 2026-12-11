import * as prescriptionService from '../services/prescription-service.js';

// Create a prescription for a patient
export const createPrescription = async (req, res, next) => {
  try {
    const prescription = await prescriptionService.createPrescription(
      req.params.id,
      req.body,
      req.user,
    );

    return res.status(201).json({
      success: true,
      message: 'Prescription created successfully.',
      data: prescription,
    });
  } catch (error) {
    next(error);
  }
};

// Retrieve a patient's prescriptions
export const getPatientPrescriptions = async (req, res, next) => {
  try {
    const prescriptions = await prescriptionService.listPatientPrescriptions(
      req.params.id,
      req.user,
    );

    return res.status(200).json({
      success: true,
      message: 'Prescriptions retrieved successfully.',
      data: prescriptions,
    });
  } catch (error) {
    next(error);
  }
};
