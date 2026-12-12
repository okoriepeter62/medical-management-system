import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

import prisma from '../config/db.js';
import paystackConfig from '../config/paystack.js';

const httpError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const toKobo = (amount) => {
  const kobo = Math.round(Number(amount) * 100);

  if (!Number.isSafeInteger(kobo)) {
    throw httpError(400, 'The payment amount is too large.');
  }

  return kobo;
};

const fromKobo = (amount) => (amount / 100).toFixed(2);

const generatePaymentReference = () =>
  `PAY-${Date.now()}-${randomBytes(8).toString('hex').toUpperCase()}`;

// Make authenticated requests to Paystack.
const paystackRequest = async (endpoint, options = {}) => {
  if (!paystackConfig.secretKey) {
    throw httpError(500, 'Paystack is not properly configured.');
  }

  let response;

  try {
    response = await fetch(`${paystackConfig.baseUrl}${endpoint}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${paystackConfig.secretKey}`,
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });
  } catch {
    throw httpError(502, 'Unable to connect to the payment gateway.');
  }

  const result = await response.json().catch(() => null);

  if (!response.ok || !result?.status) {
    throw httpError(
      502,
      result?.message || 'The payment gateway request failed.',
    );
  }

  return result.data;
};

// Initialize payment for an existing patient invoice.
export const initializePayment = async (invoiceId, user) => {
  const invoice = await prisma.invoice.findFirst({
    where: {
      id: invoiceId,
      patient: {
        userId: user.id,
      },
    },
    include: {
      patient: {
        include: {
          user: {
            select: {
              email: true,
            },
          },
        },
      },
    },
  });

  if (!invoice) {
    throw httpError(404, 'Invoice not found.');
  }

  if (!['ISSUED', 'PARTIALLY_PAID'].includes(invoice.status)) {
    throw httpError(400, 'This invoice is not available for payment.');
  }

  if (invoice.currency !== 'NGN') {
    throw httpError(400, 'Only NGN payments are currently supported.');
  }

  const totalKobo = toKobo(invoice.totalAmount);
  const paidKobo = toKobo(invoice.amountPaid);
  const outstandingKobo = totalKobo - paidKobo;

  if (outstandingKobo <= 0) {
    throw httpError(400, 'This invoice has already been fully paid.');
  }

  const pendingPayment = await prisma.payment.findFirst({
    where: {
      invoiceId: invoice.id,
      method: 'PAYSTACK',
      status: 'PENDING',
    },
  });

  if (pendingPayment) {
    throw httpError(
      409,
      'A payment is already pending for this invoice. Please verify its status first.',
    );
  }

  const reference = generatePaymentReference();

  const payment = await prisma.payment.create({
    data: {
      invoiceId: invoice.id,
      amount: fromKobo(outstandingKobo),
      currency: 'NGN',
      method: 'PAYSTACK',
      status: 'PENDING',
      providerReference: reference,
    },
  });

  try {
    const gatewayData = await paystackRequest('/transaction/initialize', {
      method: 'POST',
      body: JSON.stringify({
        email: invoice.patient.user.email,
        amount: outstandingKobo,
        currency: 'NGN',
        reference,
        metadata: {
          invoiceId: invoice.id,
          invoiceNumber: invoice.invoiceNumber,
          paymentId: payment.id,
        },
      }),
    });

    if (!gatewayData.authorization_url || !gatewayData.access_code) {
      throw httpError(
        502,
        'The payment gateway did not return a checkout link.',
      );
    }

    return {
      payment: {
        id: payment.id,
        invoiceId: payment.invoiceId,
        amount: payment.amount,
        currency: payment.currency,
        status: payment.status,
        reference,
      },
      checkout: {
        authorizationUrl: gatewayData.authorization_url,
        accessCode: gatewayData.access_code,
        reference: gatewayData.reference,
      },
    };
  } catch (error) {
    await prisma.payment.update({
      where: {
        id: payment.id,
      },
      data: {
        status: 'FAILED',
      },
    });

    throw error;
  }
};

// Verify a transaction directly with Paystack.
export const verifyAndRecordPayment = async (reference, user = null) => {
  const payment = await prisma.payment.findUnique({
    where: {
      providerReference: reference,
    },
    include: {
      invoice: {
        select: {
          patient: {
            select: {
              userId: true,
            },
          },
        },
      },
    },
  });

  if (!payment) {
    throw httpError(404, 'Payment reference not found.');
  }

  // Patients can only verify payments belonging to their own invoices.
  if (user?.role === 'PATIENT' && payment.invoice.patient.userId !== user.id) {
    throw httpError(404, 'Payment reference not found.');
  }

  const gatewayData = await paystackRequest(
    `/transaction/verify/${encodeURIComponent(reference)}`,
  );

  if (gatewayData.reference !== reference) {
    throw httpError(400, 'Payment reference mismatch.');
  }

  if (gatewayData.status !== 'success') {
    return {
      verified: false,
      gatewayStatus: gatewayData.status,
      payment,
    };
  }

  if (gatewayData.amount !== toKobo(payment.amount)) {
    throw httpError(400, 'Payment amount does not match the invoice.');
  }

  if (gatewayData.currency !== payment.currency) {
    throw httpError(400, 'Payment currency does not match.');
  }

  return prisma.$transaction(
    async (tx) => {
      const currentPayment = await tx.payment.findUnique({
        where: {
          id: payment.id,
        },
      });

      if (!currentPayment) {
        throw httpError(404, 'Payment record not found.');
      }

      if (currentPayment.status === 'SUCCESSFUL') {
        return {
          verified: true,
          payment: currentPayment,
          message: 'Payment was already recorded.',
        };
      }

      if (currentPayment.status !== 'PENDING') {
        throw httpError(400, 'This payment is no longer pending.');
      }

      const invoice = await tx.invoice.findUnique({
        where: {
          id: currentPayment.invoiceId,
        },
      });

      if (!invoice) {
        throw httpError(404, 'Invoice not found.');
      }

      if (invoice.status === 'CANCELLED') {
        throw httpError(400, 'This invoice has been cancelled.');
      }

      const currentPaidKobo = toKobo(invoice.amountPaid);
      const totalKobo = toKobo(invoice.totalAmount);
      const paymentKobo = toKobo(currentPayment.amount);
      const newPaidKobo = currentPaidKobo + paymentKobo;

      if (newPaidKobo > totalKobo) {
        throw httpError(400, 'Payment would exceed the invoice total.');
      }

      const newStatus = newPaidKobo === totalKobo ? 'PAID' : 'PARTIALLY_PAID';

      const updatedPayment = await tx.payment.update({
        where: {
          id: currentPayment.id,
        },
        data: {
          status: 'SUCCESSFUL',
          transactionId: String(gatewayData.id),
          paymentDate: gatewayData.paid_at
            ? new Date(gatewayData.paid_at)
            : new Date(),
          metadata: {
            channel: gatewayData.channel || null,
            gatewayStatus: gatewayData.status,
          },
        },
      });

      await tx.invoice.update({
        where: {
          id: invoice.id,
        },
        data: {
          amountPaid: fromKobo(newPaidKobo),
          status: newStatus,
        },
      });

      return {
        verified: true,
        payment: updatedPayment,
        invoiceId: invoice.id,
        invoiceStatus: newStatus,
      };
    },
    {
      isolationLevel: 'Serializable',
    },
  );
};

// Verify Paystack's webhook signature.
export const verifyWebhookSignature = (signature, rawBody) => {
  if (
    typeof signature !== 'string' ||
    !/^[a-f0-9]{128}$/i.test(signature) ||
    !Buffer.isBuffer(rawBody) ||
    !paystackConfig.secretKey
  ) {
    return false;
  }

  const expectedSignature = createHmac('sha512', paystackConfig.secretKey)
    .update(rawBody)
    .digest('hex');

  return timingSafeEqual(
    Buffer.from(signature, 'hex'),
    Buffer.from(expectedSignature, 'hex'),
  );
};

// Process Paystack webhook events.
export const processPaymentWebhook = async (signature, rawBody, event) => {
  if (!verifyWebhookSignature(signature, rawBody)) {
    throw httpError(401, 'Invalid payment gateway signature.');
  }

  if (event?.event !== 'charge.success') {
    return {
      received: true,
      processed: false,
      message: 'Event acknowledged.',
    };
  }

  const reference = event?.data?.reference;

  if (!reference) {
    throw httpError(400, 'Payment reference is missing from the event.');
  }

  const result = await verifyAndRecordPayment(reference);

  return {
    received: true,
    processed: result.verified,
    data: result,
  };
};
