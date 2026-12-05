import { z } from 'zod';

const soapSchema = z.object({
  subjective: z.string().trim().max(5000).optional(),
  objective: z.string().trim().max(5000).optional(),
  assessment: z.string().trim().max(5000).optional(),
  plan: z.string().trim().max(5000).optional(),
});

export const createRecordSchema = z.object({
  appointmentId: z.string().uuid('appointmentId must be a valid UUID.').optional(),
  symptoms: z.string().trim().max(5000).optional(),
  diagnosis: z.string().trim().max(5000).optional(),
  clinicalNotes: z.string().trim().max(10000).optional(),
  treatmentPlan: z.string().trim().max(5000).optional(),
  followUpDate: z.string().datetime({ message: 'followUpDate must be a valid ISO datetime string.' }).optional(),
  soap: soapSchema.optional(),
}).refine(
  (data) => data.symptoms || data.diagnosis || data.clinicalNotes || data.treatmentPlan || data.soap,
  { message: 'Provide at least one of symptoms, diagnosis, clinicalNotes, treatmentPlan, or soap.' },
);

export const updateRecordSchema = z.object({
  symptoms: z.string().trim().max(5000).optional(),
  diagnosis: z.string().trim().max(5000).optional(),
  clinicalNotes: z.string().trim().max(10000).optional(),
  treatmentPlan: z.string().trim().max(5000).optional(),
  followUpDate: z.string().datetime({ message: 'followUpDate must be a valid ISO datetime string.' }).nullable().optional(),
  soap: soapSchema.optional(),
  followUpRemarks: z.string().trim().max(5000).optional(),
  remarks: z.string().trim().max(5000).optional(),
  amendmentReason: z.string().trim().min(3).max(1000).optional(),
}).refine(
  (data) =>
    data.symptoms !== undefined ||
    data.diagnosis !== undefined ||
    data.clinicalNotes !== undefined ||
    data.treatmentPlan !== undefined ||
    data.followUpDate !== undefined ||
    data.soap !== undefined ||
    data.followUpRemarks !== undefined ||
    data.remarks !== undefined,
  { message: 'Provide at least one field to update.' },
);
