import { z } from 'zod';

const staffRoles = ['ADMIN', 'DOCTOR', 'NURSE', 'LAB_TECHNICIAN'];

export const updateStaffSchema = z
  .object({
    role: z.enum(staffRoles).optional(),
    specialization: z.string().trim().min(1).optional(),
    specialty: z.string().trim().min(1).optional(), // accept spec wording
    department: z.string().trim().min(1).optional(),
    phone: z.string().trim().min(1).optional(),
    licenseNumber: z.string().trim().min(1).optional(),
    isActive: z.boolean().optional(), // account status
  })
  .refine(
    (data) =>
      data.role !== undefined ||
      data.specialization !== undefined ||
      data.specialty !== undefined ||
      data.department !== undefined ||
      data.phone !== undefined ||
      data.licenseNumber !== undefined ||
      data.isActive !== undefined,
    { message: 'Provide at least one field to update.' },
  );