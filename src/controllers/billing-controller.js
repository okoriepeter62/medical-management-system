import * as billingService from '../services/billing-service.js';

// Create an itemized invoice
export const createInvoice = async (req, res, next) => {
  try {
    const invoice = await billingService.createInvoice(req.body, req.user);

    return res.status(201).json({
      success: true,
      message: 'Invoice created successfully.',
      data: invoice,
    });
  } catch (error) {
    next(error);
  }
};

// Retrieve invoices
export const getInvoices = async (req, res, next) => {
  try {
    const invoices = await billingService.listInvoices(req.user);

    return res.status(200).json({
      success: true,
      message: 'Invoices retrieved successfully.',
      data: invoices,
    });
  } catch (error) {
    next(error);
  }
};
