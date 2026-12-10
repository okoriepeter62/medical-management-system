import { z } from 'zod';

const bloodGroups = [
  'A_POSITIVE',
  'A_NEGATIVE',
  'B_POSITIVE',
  'B_NEGATIVE',
  'AB_POSITIVE',
  'AB_NEGATIVE',
  'O_POSITIVE',
  'O_NEGATIVE',
];

const patientStatuses = [
  'WAITING',
  'IN_TRIAGE',
  'WITH_DOCTOR',
  'ADMITTED',
  'DISCHARGED',
];

// Register a walk-in patient
export const createPatientSchema = z.object({
  firstName: z.string().trim().min(2, 'First name must contain at least 2 characters.'),
  lastName: z.string().trim().min(2, 'Last name must contain at least 2 characters.'),

  email: z.string().trim().email('Please provide a valid email address.').toLowerCase(),

  dateOfBirth: z.string().date('Date of birth must use YYYY-MM-DD format.').optional(),

  gender: z.enum([
    'MALE',
    'FEMALE',
    'OTHER',
    'PREFER_NOT_TO_SAY',
  ]).optional(),

  bloodGroup: z.enum(bloodGroups).optional(),

  phone: z.string().trim().min(7).optional(),
  address: z.string().trim().min(3).optional(),

  allergies: z.array(z.string().trim().min(1)).optional(),

  emergencyContactName: z.string().trim().min(2).optional(),
  emergencyContactPhone: z.string().trim().min(7).optional(),
});

// Search and pagination
export const listPatientsSchema = z.object({
  search: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

// Update patient information
export const updatePatientSchema = z
  .object({
    firstName: z.string().trim().min(2).optional(),
    lastName: z.string().trim().min(2).optional(),

    dateOfBirth: z.string().date('Date of birth must use YYYY-MM-DD format.').optional(),

    gender: z.enum([
      'MALE',
      'FEMALE',
      'OTHER',
      'PREFER_NOT_TO_SAY',
    ]).optional(),

    bloodGroup: z.enum(bloodGroups).nullable().optional(),

    phone: z.string().trim().min(7).nullable().optional(),
    address: z.string().trim().min(3).nullable().optional(),

    allergies: z.array(z.string().trim().min(1)).optional(),

    emergencyContactName: z.string().trim().min(2).nullable().optional(),
    emergencyContactPhone: z.string().trim().min(7).nullable().optional(),
  })
  .refine(
    (data) => Object.keys(data).length > 0,
    { message: 'Provide at least one field to update.' },
  );

// Update patient hospital workflow status
export const updatePatientStatusSchema = z.object({
  status: z.enum(patientStatuses),
});