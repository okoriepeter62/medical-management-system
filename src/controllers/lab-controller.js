import * as labService from '../services/lab-service.js';

// Request a laboratory investigation
export const requestLab = async (req, res, next) => {
  try {
    const labRequest = await labService.requestLab(
      req.params.id,
      req.body,
      req.user,
    );

    return res.status(201).json({
      success: true,
      message: 'Laboratory investigation requested successfully.',
      data: labRequest,
    });
  } catch (error) {
    next(error);
  }
};

// Retrieve a patient's laboratory requests and results
export const getPatientLabs = async (req, res, next) => {
  try {
    const labRequests = await labService.listPatientLabs(
      req.params.id,
      req.user,
    );

    return res.status(200).json({
      success: true,
      message: 'Laboratory records retrieved successfully.',
      data: labRequests,
    });
  } catch (error) {
    next(error);
  }
};

// Submit or update a laboratory result
export const updateLabResult = async (req, res, next) => {
  try {
    const labResult = await labService.updateLabResult(
      req.params.labId,
      req.body,
      req.user,
      req.file,
    );

    return res.status(200).json({
      success: true,
      message: 'Laboratory result submitted successfully.',
      data: labResult,
    });
  } catch (error) {
    next(error);
  }
};
