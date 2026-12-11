import prisma from '../config/db.js';

const httpError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

// Fields returned when retrieving prescriptions
const prescriptionSelect = {
  id: true,
  patientId: true,
  prescribedById: true,
  medicalRecordId: true,
  medicationName: true,
  dosage: true,
  frequency: true,
  route: true,
  durationDays: true,
  quantity: true,
  instructions: true,
  status: true,
  prescribedAt: true,
  createdAt: true,
  updatedAt: true,

  prescribedBy: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
      specialization: true,
    },
  },
};

// Verify that the patient exists
const ensurePatientExists = async (patientId) => {
  const patient = await prisma.patientProfile.findUnique({
    where: { id: patientId },
    select: { id: true, userId: true },
  });

  if (!patient) {
    throw httpError(404, 'Patient not found.');
  }

  return patient;
};

// Get the authenticated doctor's staff profile
const getDoctorProfile = async (userId) => {
  const doctor = await prisma.staffProfile.findUnique({
    where: { userId },
    select: {
      id: true,
      user: {
        select: {
          role: true,
          isActive: true,
        },
      },
    },
  });

  if (!doctor) {
    throw httpError(404, 'Doctor staff profile not found.');
  }

  if (doctor.user.role !== 'DOCTOR') {
    throw httpError(403, 'Only doctors can create prescriptions.');
  }

  if (!doctor.user.isActive) {
    throw httpError(403, 'Doctor account is inactive.');
  }

  return doctor;
};

// Ensure patients can only access their own prescriptions
const assertCanAccessPatientPrescriptions = async (patient, user) => {
  if (user.role === 'PATIENT' && patient.userId !== user.id) {
    throw httpError(
      403,
      'You do not have permission to access these prescriptions.',
    );
  }
};

// Create a prescription for a patient
export const createPrescription = async (patientId, data, user) => {
  await ensurePatientExists(patientId);

  const doctor = await getDoctorProfile(user.id);

  // Confirm that the medical record belongs to this patient
  const medicalRecord = await prisma.medicalRecord.findUnique({
    where: { id: data.medicalRecordId },
    select: {
      id: true,
      patientId: true,
    },
  });

  if (!medicalRecord) {
    throw httpError(404, 'Medical record not found.');
  }

  if (medicalRecord.patientId !== patientId) {
    throw httpError(
      400,
      'Medical record does not belong to this patient.',
    );
  }

  return prisma.prescription.create({
    data: {
      patientId,
      prescribedById: doctor.id,
      medicalRecordId: data.medicalRecordId,
      medicationName: data.medicationName,
      dosage: data.dosage,
      frequency: data.frequency,
      route: data.route,
      durationDays: data.durationDays,
      quantity: data.quantity,
      instructions: data.instructions,
    },
    select: prescriptionSelect,
  });
};

// Retrieve active and previous prescriptions
export const listPatientPrescriptions = async (patientId, user) => {
  const patient = await ensurePatientExists(patientId);

  await assertCanAccessPatientPrescriptions(patient, user);

  return prisma.prescription.findMany({
    where: { patientId },
    select: prescriptionSelect,
    orderBy: {
      prescribedAt: 'desc',
    },
  });
};
