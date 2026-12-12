import { z } from 'zod';

// Initialize payment for an existing invoice
export const initializePaymentSchema = z.object({
  invoiceId: z.string().uuid('invoiceId must be a valid UUID.'),
});
