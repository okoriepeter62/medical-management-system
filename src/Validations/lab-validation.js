import { z } from 'zod';

// Request a laboratory investigation
export const requestLabSchema = z.object({
  medicalRecordId: z.string().uuid('medicalRecordId must be a valid UUID.').optional(),

  testName: z.string().trim().min(2).max(200),

  description: z.string().trim().max(2000).optional(),

  priority: z.enum(['ROUTINE', 'URGENT', 'STAT']).optional(),
});

// Submit laboratory results
export const updateLabResultSchema = z.object({
  resultText: z.string().trim().min(1).max(10000),

  findings: z.string().trim().max(5000).optional(),

  referenceRange: z.string().trim().max(1000).optional(),
});
