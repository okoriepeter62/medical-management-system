import prisma from '../config/db.js';
import { uploadToCloudinary } from '../integrations/storage-service.js';

const httpError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

// Fields returned for laboratory requests
const labRequestSelect = {
  id: true,
  patientId: true,
  requestedById: true,
  medicalRecordId: true,
  testName: true,
  description: true,
  priority: true,
  status: true,
  requestedAt: true,
  updatedAt: true,

  requestedBy: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
      specialization: true,
    },
  },

  labResult: {
    select: {
      id: true,
      performedById: true,
      resultText: true,
      findings: true,
      referenceRange: true,
      attachmentUrl: true,
      completedAt: true,

      performedBy: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          specialization: true,
        },
      },
    },
  },
};

// Verify that a patient exists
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

// Get and validate a staff profile
const getStaffProfile = async (userId, allowedRoles) => {
  const staff = await prisma.staffProfile.findUnique({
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

  if (!staff) {
    throw httpError(404, 'Staff profile not found.');
  }

  if (!allowedRoles.includes(staff.user.role)) {
    throw httpError(403, 'You do not have permission to perform this action.');
  }

  if (!staff.user.isActive) {
    throw httpError(403, 'Staff account is inactive.');
  }

  return staff;
};

// Ensure patients can only access their own laboratory records
const assertCanAccessPatientLabs = (patient, user) => {
  if (user.role === 'PATIENT' && patient.userId !== user.id) {
    throw httpError(
      403,
      'You do not have permission to access these laboratory records.',
    );
  }
};

// Create a laboratory request
export const requestLab = async (patientId, data, user) => {
  await ensurePatientExists(patientId);

  const doctor = await getStaffProfile(user.id, ['DOCTOR']);

  // Verify that the optional medical record belongs to this patient
  if (data.medicalRecordId) {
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
  }

  return prisma.labRequest.create({
    data: {
      patientId,
      requestedById: doctor.id,
      medicalRecordId: data.medicalRecordId,
      testName: data.testName,
      description: data.description,
      priority: data.priority,
    },
    select: labRequestSelect,
  });
};

// Retrieve a patient's laboratory requests and results
export const listPatientLabs = async (patientId, user) => {
  const patient = await ensurePatientExists(patientId);

  assertCanAccessPatientLabs(patient, user);

  return prisma.labRequest.findMany({
    where: { patientId },
    select: labRequestSelect,
    orderBy: {
      requestedAt: 'desc',
    },
  });
};

// Submit or update a laboratory result
export const updateLabResult = async (labId, data, user, file) => {
  const staff = await getStaffProfile(user.id, [
    'DOCTOR',
    'NURSE',
    'LAB_TECHNICIAN',
  ]);

  const labRequest = await prisma.labRequest.findUnique({
    where: { id: labId },
    select: {
      id: true,
      status: true,
      labResult: {
        select: {
          id: true,
          attachmentUrl: true,
        },
      },
    },
  });

  if (!labRequest) {
    throw httpError(404, 'Laboratory request not found.');
  }

  if (labRequest.status === 'CANCELLED') {
    throw httpError(
      400,
      'Cannot submit results for a cancelled laboratory request.',
    );
  }

  // Upload an attachment only when a file was provided
  let attachmentUrl = labRequest.labResult?.attachmentUrl ?? null;

  if (file) {
    const uploadedFile = await uploadToCloudinary(file);
    attachmentUrl = uploadedFile.url;
  }

  return prisma.$transaction(async (tx) => {
    const result = await tx.labResult.upsert({
      where: {
        labRequestId: labId,
      },

      create: {
        labRequestId: labId,
        performedById: staff.id,
        resultText: data.resultText,
        findings: data.findings,
        referenceRange: data.referenceRange,
        attachmentUrl,
      },

      update: {
        performedById: staff.id,
        resultText: data.resultText,
        findings: data.findings,
        referenceRange: data.referenceRange,
        attachmentUrl,
        completedAt: new Date(),
      },

      select: {
        id: true,
        labRequestId: true,
        performedById: true,
        resultText: true,
        findings: true,
        referenceRange: true,
        attachmentUrl: true,
        completedAt: true,
      },
    });

    await tx.labRequest.update({
      where: { id: labId },
      data: { status: 'COMPLETED' },
    });

    return result;
  });
};
