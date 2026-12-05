/**
 * Section 6: Medical Records & Consultations
 * Base URLs: /api/patients/:id/records, /api/records/:recordId
 * Owner: Oniwon Faith (Even #6)
 *
 * SOAP documentation:
 * S - Subjective, O - Objective, A - Assessment, P - Plan
 */

import * as recordService from '../services/record-service.js';

// POST /api/patients/:id/records (Doctor)
export const createRecord = async (req, res, next) => {
  try {
    const record = await recordService.createRecord(req.params.id, req.body, req.user);

    return res.status(201).json({
      success: true,
      message: 'Medical record created successfully.',
      data: record,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/patients/:id/records (Doctor, Nurse, Patient Owner)
export const getPatientRecords = async (req, res, next) => {
  try {
    const result = await recordService.listPatientRecords(req.params.id, req.user, req.query);

    return res.status(200).json({
      success: true,
      message: 'Medical records retrieved successfully.',
      data: result.records,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/records/:recordId (Doctor, Nurse, Patient Owner)
export const getRecordById = async (req, res, next) => {
  try {
    const record = await recordService.getRecordById(req.params.recordId, req.user);

    return res.status(200).json({
      success: true,
      message: 'Medical record retrieved successfully.',
      data: record,
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/records/:recordId (Doctor)
export const updateRecord = async (req, res, next) => {
  try {
    const record = await recordService.updateRecord(req.params.recordId, req.body, req.user);

    return res.status(200).json({
      success: true,
      message: 'Medical record updated successfully.',
      data: record,
    });
  } catch (error) {
    next(error);
  }
};
