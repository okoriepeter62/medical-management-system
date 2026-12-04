import { z } from 'zod';

const appointmentStatusEnum = z.enum([
  'REQUESTED',
  'SCHEDULED',
  'CONFIRMED',
  'COMPLETED',
  'CANCELLED',
  'NO_SHOW',
]);

export const createAppointmentSchema = z.object({
  patientId: z.string().uuid('patientId must be a valid UUID.').optional(),
  doctorId: z.string().uuid('doctorId must be a valid UUID.'),
  nurseId: z.string().uuid('nurseId must be a valid UUID.').optional(),
  scheduledAt: z.string().datetime({ message: 'scheduledAt must be a valid ISO datetime string.' }),
  durationMinutes: z.number().int().min(5).max(480).optional(),
  reason: z.string().trim().min(3, 'reason is required.'),
  notes: z.string().trim().max(2000).optional(),
  status: appointmentStatusEnum.optional(),
});

export const rescheduleAppointmentSchema = z.object({
  scheduledAt: z.string().datetime({ message: 'scheduledAt must be a valid ISO datetime string.' }),
  durationMinutes: z.number().int().min(5).max(480).optional(),
  reason: z.string().trim().max(500).optional(),
});

export const cancelAppointmentSchema = z.object({
  cancellationReason: z.string().trim().min(3, 'cancellationReason is required.'),
});
