import { z } from 'zod';

// Create an itemized invoice
export const createInvoiceSchema = z.object({
  patientId: z.string().uuid('patientId must be a valid UUID.'),

  items: z.array(
    z.object({
      description: z.string().trim().min(2).max(500),

      quantity: z.number().int().min(1).max(10000),

      unitPrice: z.number().min(0.01).multipleOf(0.01),
    }),
  ).min(1, 'An invoice must contain at least one item.'),

  taxAmount: z.number().nonnegative().multipleOf(0.01).default(0),

  discountAmount: z.number().nonnegative().multipleOf(0.01).default(0),

  dueDate: z.coerce.date().optional(),

  notes: z.string().trim().max(2000).optional(),
});
