import { z } from 'zod';

// Shared vital-sign fields
const vitalFieldsSchema = z.object({
  systolicBloodPressure: z
    .number()
    .int()
    .min(50)
    .max(300),

  diastolicBloodPressure: z
    .number()
    .int()
    .min(30)
    .max(200),

  temperature: z
    .number()
    .min(25)
    .max(45),

  pulseRate: z
    .number()
    .int()
    .min(20)
    .max(250),

  weightKg: z
    .number()
    .positive()
    .max(500),

  respiratoryRate: z
    .number()
    .int()
    .min(1)
    .max(100)
    .optional(),

  oxygenSaturation: z
    .number()
    .min(0)
    .max(100)
    .optional(),

  heightCm: z
    .number()
    .positive()
    .max(300)
    .optional(),

  notes: z
    .string()
    .trim()
    .max(1000)
    .optional(),
});

// Validate new vital-sign records
export const recordVitalsSchema = vitalFieldsSchema.refine(
  (data) =>
    data.systolicBloodPressure > data.diastolicBloodPressure,
  {
    message: 'Systolic blood pressure must be greater than diastolic blood pressure.',
    path: ['systolicBloodPressure'],
  },
);

// Validate corrections to existing records
export const updateVitalsSchema = vitalFieldsSchema
  .partial()
  .refine(
    (data) => Object.keys(data).length > 0,
    {
      message: 'Provide at least one field to update.',
    },
  )
  .refine(
    (data) =>
      data.systolicBloodPressure === undefined ||
      data.diastolicBloodPressure === undefined ||
      data.systolicBloodPressure > data.diastolicBloodPressure,
    {
      message: 'Systolic blood pressure must be greater than diastolic blood pressure.',
      path: ['systolicBloodPressure'],
    },
  );