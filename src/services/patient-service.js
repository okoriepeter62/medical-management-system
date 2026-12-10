import prisma from '../config/db.js';

// Fields safe to return when retrieving patient information
const patientSelect = {
  id: true,
  userId: true,
  firstName: true,
  lastName: true,
  dateOfBirth: true,
  gender: true,
  bloodGroup: true,
  phone: true,
  address: true,
  allergies: true,
  emergencyContactName: true,
  emergencyContactPhone: true,
  status: true,
  createdAt: true,
  updatedAt: true,

  user: {
    select: {
      id: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
  },
};

// Standard patient-not-found error
const notFound = () => {
  const error = new Error('Patient not found.');
  error.statusCode = 404;
  return error;
};

// Convert date strings into JavaScript Date objects
const preparePatientData = (data) => {
  const preparedData = { ...data };

  if (preparedData.dateOfBirth) {
    preparedData.dateOfBirth = new Date(
      `${preparedData.dateOfBirth}T00:00:00.000Z`,
    );
  }

  return preparedData;
};

// Register a walk-in patient
export const createPatient = async (patientData) => {
  const {
    firstName,
    lastName,
    email,
    ...profileData
  } = patientData;

  try {
    const preparedProfileData = preparePatientData(profileData);

    const patient = await prisma.user.create({
      data: {
        email,
        passwordHash: null,
        role: 'PATIENT',

        patientProfile: {
          create: {
            firstName,
            lastName,
            ...preparedProfileData,
          },
        },
      },

      select: {
        id: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,

        patientProfile: {
          select: patientSelect,
        },
      },
    });

    return {
      ...patient.patientProfile,
      accountSetupPending: true,
    };
  } catch (error) {
    if (error.code === 'P2002') {
      const duplicateError = new Error(
        'A user account with this email address already exists.',
      );

      duplicateError.statusCode = 409;
      throw duplicateError;
    }

    throw error;
  }
};

// Retrieve searchable and paginated patient records
export const listPatients = async ({
  search,
  page = 1,
  limit = 10,
}) => {
  const where = {};

  if (search) {
    const searchTerm = search.trim();

    where.OR = [
      {
        firstName: {
          contains: searchTerm,
          mode: 'insensitive',
        },
      },
      {
        lastName: {
          contains: searchTerm,
          mode: 'insensitive',
        },
      },
      {
        phone: {
          contains: searchTerm,
          mode: 'insensitive',
        },
      },
      {
        user: {
          is: {
            email: {
              contains: searchTerm,
              mode: 'insensitive',
            },
          },
        },
      },
    ];
  }

  const skip = (page - 1) * limit;

  const [patients, total] = await prisma.$transaction([
    prisma.patientProfile.findMany({
      where,
      select: patientSelect,
      orderBy: {
        createdAt: 'desc',
      },
      skip,
      take: limit,
    }),

    prisma.patientProfile.count({ where }),
  ]);

  return {
    patients,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// Retrieve one patient by profile ID
export const getPatientById = async (id) => {
  const patient = await prisma.patientProfile.findUnique({
    where: { id },
    select: patientSelect,
  });

  if (!patient) {
    throw notFound();
  }

  return patient;
};

// Update patient demographic and contact information
export const updatePatient = async (id, data) => {
  const existingPatient = await prisma.patientProfile.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!existingPatient) {
    throw notFound();
  }

  const preparedData = preparePatientData(data);

  try {
    return await prisma.patientProfile.update({
      where: { id },
      data: preparedData,
      select: patientSelect,
    });
  } catch (error) {
    throw error;
  }
};

// Update patient hospital workflow status
export const updatePatientStatus = async (id, status) => {
  const existingPatient = await prisma.patientProfile.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!existingPatient) {
    throw notFound();
  }

  return prisma.patientProfile.update({
    where: { id },
    data: { status },
    select: patientSelect,
  });
};