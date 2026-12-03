import prisma from '../config/db.js';

const STAFF_ROLES = ['ADMIN', 'DOCTOR', 'NURSE', 'LAB_TECHNICIAN'];

const staffSelect = {
  id: true, // StaffProfile id
  userId: true,
  employeeId: true,
  firstName: true,
  lastName: true,
  phone: true,
  department: true,
  specialization: true,
  licenseNumber: true,
  hiredAt: true,
  createdAt: true,
  updatedAt: true,
  user: {
    select: {
      id: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
    },
  },
};

const notFound = () => {
  const err = new Error('Staff member not found.');
  err.statusCode = 404;
  return err;
};

export const listStaff = async ({ role, specialty }) => {
  const where = {
    user: {
      is: {},
    },
  };

  if (role) {
    const normalizedRole = String(role).toUpperCase();
    if (!STAFF_ROLES.includes(normalizedRole)) {
      const err = new Error('Invalid role filter.');
      err.statusCode = 400;
      throw err;
    }
    where.user.is.role = normalizedRole;
  }

  if (specialty) {
    where.specialization = {
      contains: String(specialty).trim(),
      mode: 'insensitive',
    };
  }

  return prisma.staffProfile.findMany({
    where,
    select: staffSelect,
    orderBy: { createdAt: 'desc' },
  });
};

export const getStaffById = async (id) => {
  const staff = await prisma.staffProfile.findUnique({
    where: { id },
    select: staffSelect,
  });

  if (!staff) throw notFound();
  return staff;
};

export const updateStaffById = async (id, data) => {
  const existing = await prisma.staffProfile.findUnique({
    where: { id },
    select: { id: true, userId: true },
  });

  if (!existing) throw notFound();

  const specialization = data.specialization ?? data.specialty;
  const profileData = {};
  const userData = {};

  if (specialization !== undefined) profileData.specialization = specialization;
  if (data.department !== undefined) profileData.department = data.department;
  if (data.phone !== undefined) profileData.phone = data.phone;
  if (data.licenseNumber !== undefined) profileData.licenseNumber = data.licenseNumber;

  if (data.role !== undefined) userData.role = data.role;
  if (data.isActive !== undefined) userData.isActive = data.isActive;

  try {
    return await prisma.$transaction(async (tx) => {
      if (Object.keys(userData).length > 0) {
        await tx.user.update({
          where: { id: existing.userId },
          data: userData,
        });
      }

      if (Object.keys(profileData).length > 0) {
        await tx.staffProfile.update({
          where: { id: existing.id },
          data: profileData,
        });
      }

      return tx.staffProfile.findUnique({
        where: { id: existing.id },
        select: staffSelect,
      });
    });
  } catch (error) {
    if (error.code === 'P2002') {
      const err = new Error('Duplicate value for a unique staff field.');
      err.statusCode = 409;
      throw err;
    }
    throw error;
  }
};

export const deactivateStaffById = async (id) => {
  const existing = await prisma.staffProfile.findUnique({
    where: { id },
    select: { id: true, userId: true },
  });

  if (!existing) throw notFound();

  await prisma.user.update({
    where: { id: existing.userId },
    data: { isActive: false },
  });

  return prisma.staffProfile.findUnique({
    where: { id },
    select: staffSelect,
  });
};