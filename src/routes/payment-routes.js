/**
 * Section 9B: Payment Processing
 * Base URL: /api/payments
 * Owner: Okorie Peter Chinecherem (#9)
 */

import express from 'express';

import * as paymentController from '../controllers/payment-controller.js';

import authenticate from '../middlewares/auth-middleware.js';
import authorizeRoles from '../middlewares/role-middleware.js';
import validate from '../middlewares/validation-middleware.js';

import { initializePaymentSchema } from '../Validations/payment-validation.js';

const router = express.Router();

// Patient: Initialize payment for their own invoice.
router.post(
  '/initialize',
  authenticate,
  authorizeRoles('PATIENT'),
  validate(initializePaymentSchema),
  paymentController.initializePayment,
);

// Paystack: Confirm payment through a verified webhook signature.
// No user authentication; the service validates Paystack's signature.
router.post(
  '/webhook',
  paymentController.paymentWebhook,
);

// Patient/Admin: Verify a transaction reference.
router.get(
  '/verify/:reference',
  authenticate,
  authorizeRoles('PATIENT', 'ADMIN'),
  paymentController.verifyPayment,
);

export default router;