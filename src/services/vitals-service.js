import prisma from '../config/db.js';

// Standard patient-not-found error
const patientNotFound = () => {
  const error = new Error('Patient not found.');
  error.statusCode = 404;
  return error;
};

// Standard vital-sign-not-found error
const vitalNotFound = () => {
  const error = new Error('Vital signs record not found.');
  error.statusCode = 404;
  return error;
};

// Standard validation error
const validationError = (message) => {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
};

// Fields returned when retrieving vital signs
const vitalSelect = {
  id: true,
  patientId: true,
  recordedById: true,
  systolicBloodPressure: true,
  diastolicBloodPressure: true,
  temperature: true,
  pulseRate: true,
  respiratoryRate: true,
  oxygenSaturation: true,
  heightCm: true,
  weightKg: true,
  notes: true,
  recordedAt: true,
  createdAt: true,
  updatedAt: true,
};

// Record new patient vital signs
export const recordVitals = async (patientId, recordedById, data) => {
  const patient = await prisma.patientProfile.findUnique({
    where: { id: patientId },
    select: { id: true },
  });

  if (!patient) {
    throw patientNotFound();
  }

  return prisma.vitalSign.create({
    data: {
      patientId,
      recordedById,
      ...data,
    },
    select: vitalSelect,
  });
};

// Retrieve a patient's vital signs history
export const getPatientVitals = async (patientId) => {
  const patient = await prisma.patientProfile.findUnique({
    where: { id: patientId },
    select: { id: true },
  });

  if (!patient) {
    throw patientNotFound();
  }

  return prisma.vitalSign.findMany({
    where: { patientId },
    select: vitalSelect,
    orderBy: {
      recordedAt: 'asc',
    },
  });
};

// Correct an existing vital signs record
export const updateVital = async (vitalId, data) => {
  const existingVital = await prisma.vitalSign.findUnique({
    where: { id: vitalId },
    select: {
      id: true,
      systolicBloodPressure: true,
      diastolicBloodPressure: true,
    },
  });

  if (!existingVital) {
    throw vitalNotFound();
  }

  // Validate blood pressure using the existing values
  // whenever only one blood pressure field is being corrected.
  const systolic =
    data.systolicBloodPressure ??
    existingVital.systolicBloodPressure;

  const diastolic =
    data.diastolicBloodPressure ??
    existingVital.diastolicBloodPressure;

  if (
    systolic !== null &&
    diastolic !== null &&
    systolic <= diastolic
  ) {
    throw validationError(
      'Systolic blood pressure must be greater than diastolic blood pressure.',
    );
  }

  return prisma.vitalSign.update({
    where: { id: vitalId },
    data,
    select: vitalSelect,
  });
};