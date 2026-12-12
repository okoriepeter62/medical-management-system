/**
 * Section 9A: Billing & Invoices
 * Base URL: /api/billing/invoices
 * Owner: Okorie Peter Chinecherem (#9)
 */

import express from 'express';

import * as billingController from '../controllers/billing-controller.js';

import authenticate from '../middlewares/auth-middleware.js';
import authorizeRoles from '../middlewares/role-middleware.js';
import validate from '../middlewares/validation-middleware.js';

import { createInvoiceSchema } from '../Validations/billing-validation.js';

const router = express.Router();

// All billing routes require authentication.
router.use(authenticate);

// POST /invoices - Generate itemized invoices (Nurse, Admin)
router.post(
  '/invoices',
  authorizeRoles('NURSE', 'ADMIN'),
  validate(createInvoiceSchema),
  billingController.createInvoice,
);

// GET /invoices - Admin sees all invoices; patients see their own.
router.get(
  '/invoices',
  authorizeRoles('ADMIN', 'PATIENT'),
  billingController.getInvoices,
);

export default router;
