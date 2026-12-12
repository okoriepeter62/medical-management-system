// Paystack API configuration.

const paystackConfig = {
  baseUrl: process.env.PAYSTACK_BASE_URL || 'https://api.paystack.co',
  secretKey: process.env.PAYSTACK_SECRET_KEY,
};

export default paystackConfig;
