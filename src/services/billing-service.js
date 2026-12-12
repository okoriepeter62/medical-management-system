import { randomBytes } from 'node:crypto';
import prisma from '../config/db.js';

const httpError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

// Convert monetary values to kobo to avoid floating-point calculations.
const toKobo = (amount) => {
  const kobo = Math.round(amount * 100);

  if (!Number.isSafeInteger(kobo)) {
    throw httpError(400, 'The supplied monetary amount is too large.');
  }

  return kobo;
};

const fromKobo = (amount) => (amount / 100).toFixed(2);

// Fields returned when retrieving invoices
const invoiceSelect = {
  id: true,
  invoiceNumber: true,
  patientId: true,
  createdById: true,
  subtotal: true,
  taxAmount: true,
  discountAmount: true,
  totalAmount: true,
  amountPaid: true,
  currency: true,
  status: true,
  issuedAt: true,
  dueDate: true,
  notes: true,
  createdAt: true,
  updatedAt: true,

  items: {
    select: {
      id: true,
      description: true,
      quantity: true,
      unitPrice: true,
      lineTotal: true,
    },
  },

    patient: {
    select: {
      id: true,
      userId: true,
      firstName: true,
      lastName: true,
      user: {
        select: {
          email: true,
        },
      },
    },
  },

   createdBy: {
    select: {
      id: true,
      email: true,
    },
  },
};

// Confirm that the patient exists
const ensurePatientExists = async (patientId) => {
  const patient = await prisma.patientProfile.findUnique({
    where: { id: patientId },
    select: {
      id: true,
      userId: true,
    },
  });

  if (!patient) {
    throw httpError(404, 'Patient not found.');
  }

  return patient;
};

// Generate a unique invoice number
const generateInvoiceNumber = () => {
  const timestamp = Date.now();
  const random = randomBytes(4).toString('hex').toUpperCase();

  return `INV-${timestamp}-${random}`;
};

// Create an itemized invoice
export const createInvoice = async (data, user) => {
  await ensurePatientExists(data.patientId);

  const items = data.items.map((item) => {
    const unitPriceKobo = toKobo(item.unitPrice);
    const lineTotalKobo = unitPriceKobo * item.quantity;

    if (!Number.isSafeInteger(lineTotalKobo)) {
      throw httpError(400, 'An invoice item amount is too large.');
    }

    return {
      description: item.description,
      quantity: item.quantity,
      unitPrice: fromKobo(unitPriceKobo),
      lineTotal: fromKobo(lineTotalKobo),
      lineTotalKobo,
    };
  });

  const subtotalKobo = items.reduce(
    (total, item) => total + item.lineTotalKobo,
    0,
  );

  const taxKobo = toKobo(data.taxAmount ?? 0);
  const discountKobo = toKobo(data.discountAmount ?? 0);

  if (!Number.isSafeInteger(subtotalKobo + taxKobo)) {
    throw httpError(400, 'The invoice total is too large.');
  }

  if (discountKobo > subtotalKobo + taxKobo) {
    throw httpError(400, 'Discount cannot exceed the invoice subtotal and tax.');
  }

  const totalKobo = subtotalKobo + taxKobo - discountKobo;

  if (totalKobo <= 0) {
    throw httpError(400, 'Invoice total must be greater than zero.');
  }

  const invoiceNumber = generateInvoiceNumber();

  return prisma.$transaction(async (tx) => {
    return tx.invoice.create({
      data: {
        invoiceNumber,
        patientId: data.patientId,
        createdById: user.id,
        subtotal: fromKobo(subtotalKobo),
        taxAmount: fromKobo(taxKobo),
        discountAmount: fromKobo(discountKobo),
        totalAmount: fromKobo(totalKobo),
        currency: 'NGN',
        status: 'ISSUED',
        issuedAt: new Date(),
        dueDate: data.dueDate,
        notes: data.notes,

        items: {
          create: items.map((item) => ({
            description: item.description,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            lineTotal: item.lineTotal,
          })),
        },
      },

      select: invoiceSelect,
    });
  });
};

// Retrieve invoices based on the authenticated user's role
export const listInvoices = async (user) => {
  const where = user.role === 'PATIENT'
    ? {
        patient: {
          userId: user.id,
        },
      }
    : {};

  return prisma.invoice.findMany({
    where,
    select: invoiceSelect,
    orderBy: {
      createdAt: 'desc',
    },
  });
};
