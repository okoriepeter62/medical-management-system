/**
 * Section 9B: Payment Processing
 * Base URL: /api/payments
 * Owner: Okorie Peter Chinecherem (#9)
 * Integration: Paystack
 */

import * as paymentService from '../services/payment-service.js';

// Initialize payment for a patient invoice.
export const initializePayment = async (req, res, next) => {
  try {
    const result = await paymentService.initializePayment(
      req.body.invoiceId,
      req.user,
    );

    return res.status(201).json({
      success: true,
      message: 'Payment initialized successfully.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// Receive payment confirmation from Paystack.
export const paymentWebhook = async (req, res, next) => {
  try {
    const result = await paymentService.processPaymentWebhook(
      req.headers['x-paystack-signature'],
      req.rawBody,
      req.body,
    );

    return res.status(200).json({
      success: true,
      message: 'Webhook received successfully.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// Verify a payment reference.
export const verifyPayment = async (req, res, next) => {
  try {
    const result = await paymentService.verifyAndRecordPayment(
      req.params.reference,
      req.user,
    );

    return res.status(200).json({
      success: true,
      message: result.verified
        ? 'Payment verified successfully.'
        : 'Payment has not been confirmed.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};