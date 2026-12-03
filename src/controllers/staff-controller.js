/**
 * Section 2: Staff Management
 * Base URL: /api/staff
 * Owner: Oniwon Faith (#2)
 */
import * as staffService from '../services/staff-service.js';

// GET /api/staff (Authenticated)
export const getAllStaff = async (req, res, next) => {
  try {
    const { role, specialty, specialization } = req.query;
    const staff = await staffService.listStaff({
      role,
      specialty: specialty ?? specialization,
    });

    return res.status(200).json({
      success: true,
      message: 'Staff retrieved successfully.',
      data: staff,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/staff/:id (Authenticated)
export const getStaffById = async (req, res, next) => {
  try {
    const staff = await staffService.getStaffById(req.params.id);

    return res.status(200).json({
      success: true,
      message: 'Staff member retrieved successfully.',
      data: staff,
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/staff/:id (Admin)
export const updateStaff = async (req, res, next) => {
  try {
    const staff = await staffService.updateStaffById(req.params.id, req.body);

    return res.status(200).json({
      success: true,
      message: 'Staff member updated successfully.',
      data: staff,
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/staff/:id (Admin)
export const deactivateStaff = async (req, res, next) => {
  try {
    const staff = await staffService.deactivateStaffById(req.params.id);

    return res.status(200).json({
      success: true,
      message: 'Staff account deactivated successfully.',
      data: staff,
    });
  } catch (error) {
    next(error);
  }
};