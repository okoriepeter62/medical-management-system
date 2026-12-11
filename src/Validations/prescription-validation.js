import { z } from 'zod';

// Validate a new medication prescription
export const createPrescriptionSchema = z.object({
  medicalRecordId: z.string().uuid('medicalRecordId must be a valid UUID.'),

  medicationName: z.string().trim().min(2).max(200),

  dosage: z.string().trim().min(1).max(100),

  frequency: z.string().trim().min(1).max(100),

  route: z.string().trim().max(100).optional(),

  durationDays: z.number().int().positive().optional(),

  quantity: z.number().int().positive().optional(),

  instructions: z.string().trim().max(2000).optional(),
});
