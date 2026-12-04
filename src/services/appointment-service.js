import prisma from '../config/db.js';

const APPOINTMENT_STATUSES = [
  'REQUESTED',
  'SCHEDULED',
  'CONFIRMED',
  'COMPLETED',
  'CANCELLED',
  'NO_SHOW',
];

const appointmentSelect = {
  id: true,
  patientId: true,
  doctorId: true,
  nurseId: true,
  createdById: true,
  scheduledAt: true,
  durationMinutes: true,
  reason: true,
  notes: true,
  status: true,
  cancellationReason: true,
  createdAt: true,
  updatedAt: true,
  patient: {
    select: {
      id: true,
      userId: true,
      firstName: true,
      lastName: true,
      phone: true,
    },
  },
  doctor: {
    select: {
      id: true,
      userId: true,
      firstName: true,
      lastName: true,
      specialization: true,
      department: true,
    },
  },
  nurse: {
    select: {
      id: true,
      userId: true,
      firstName: true,
      lastName: true,
      department: true,
    },
  },
  createdBy: {
    select: {
      id: true,
      email: true,
      role: true,
    },
  },
};

const httpError = (statusCode, message) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

const parseDateOnly = (dateStr) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const start = new Date(`${dateStr}T00:00:00.000Z`);
  const end = new Date(`${dateStr}T23:59:59.999Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return null;
  return { gte: start, lte: end };
};

const getPatientProfileByUserId = async (userId) => {
  const profile = await prisma.patientProfile.findUnique({
    where: { userId },
    select: { id: true, userId: true },
  });
  if (!profile) throw httpError(404, 'Patient profile not found for this user.');
  return profile;
};

const ensureDoctorExists = async (doctorId) => {
  const doctor = await prisma.staffProfile.findUnique({
    where: { id: doctorId },
    select: { id: true, user: { select: { role: true, isActive: true } } },
  });
  if (!doctor) throw httpError(404, 'Doctor not found.');
  if (doctor.user.role !== 'DOCTOR') throw httpError(400, 'Selected staff member is not a doctor.');
  if (!doctor.user.isActive) throw httpError(400, 'Selected doctor is not active.');
  return doctor;
};

const ensurePatientExists = async (patientId) => {
  const patient = await prisma.patientProfile.findUnique({
    where: { id: patientId },
    select: { id: true, userId: true },
  });
  if (!patient) throw httpError(404, 'Patient not found.');
  return patient;
};

const ensureNurseExists = async (nurseId) => {
  const nurse = await prisma.staffProfile.findUnique({
    where: { id: nurseId },
    select: { id: true, user: { select: { role: true, isActive: true } } },
  });
  if (!nurse) throw httpError(404, 'Nurse not found.');
  if (nurse.user.role !== 'NURSE') throw httpError(400, 'Selected staff member is not a nurse.');
  if (!nurse.user.isActive) throw httpError(400, 'Selected nurse is not active.');
  return nurse;
};

const assertCanAccessAppointment = async (appointment, user) => {
  if (!user) throw httpError(401, 'Authentication required.');
  if (user.role !== 'PATIENT') return true;

  const patientProfile = await getPatientProfileByUserId(user.id);
  if (appointment.patientId !== patientProfile.id) {
    throw httpError(403, 'You do not have permission to access this appointment.');
  }
  return true;
};

export const createAppointment = async (data, user) => {
  const doctor = await ensureDoctorExists(data.doctorId);

  let patientId = data.patientId;
  if (user.role === 'PATIENT') {
    const ownProfile = await getPatientProfileByUserId(user.id);
    if (patientId && patientId !== ownProfile.id) {
      throw httpError(403, 'Patients can only book appointments for themselves.');
    }
    patientId = ownProfile.id;
  }

  if (!patientId) throw httpError(400, 'patientId is required.');
  await ensurePatientExists(patientId);

  let nurseId = null;
  if (data.nurseId) {
    await ensureNurseExists(data.nurseId);
    nurseId = data.nurseId;
  }

  const scheduledAt = new Date(data.scheduledAt);
  if (Number.isNaN(scheduledAt.getTime())) throw httpError(400, 'Invalid scheduledAt date.');
  if (scheduledAt < new Date()) throw httpError(400, 'scheduledAt must be in the future.');

  const status = data.status || 'REQUESTED';
  if (!APPOINTMENT_STATUSES.includes(status)) throw httpError(400, 'Invalid appointment status.');

  return prisma.appointment.create({
    data: {
      patientId,
      doctorId: doctor.id,
      nurseId,
      createdById: user.id,
      scheduledAt,
      durationMinutes: data.durationMinutes ?? 30,
      reason: data.reason,
      notes: data.notes ?? null,
      status,
    },
    select: appointmentSelect,
  });
};

export const listAppointments = async (query, user) => {
  const where = {};

  if (user.role === 'PATIENT') {
    const ownProfile = await getPatientProfileByUserId(user.id);
    where.patientId = ownProfile.id;
  } else if (query.patient) {
    where.patientId = String(query.patient);
  }

  if (query.doctor) where.doctorId = String(query.doctor);

  if (query.status) {
    const status = String(query.status).toUpperCase();
    if (!APPOINTMENT_STATUSES.includes(status)) throw httpError(400, 'Invalid status filter.');
    where.status = status;
  }

  if (query.date) {
    const range = parseDateOnly(String(query.date));
    if (!range) throw httpError(400, 'Invalid date filter. Use YYYY-MM-DD.');
    where.scheduledAt = range;
  }

  const page = Math.min(Math.max(Number.parseInt(query.page, 10) || 1, 1), 10000);
  const limit = Math.min(Math.max(Number.parseInt(query.limit, 10) || 20, 1), 100);
  const skip = (page - 1) * limit;

  const [total, appointments] = await prisma.$transaction([
    prisma.appointment.count({ where }),
    prisma.appointment.findMany({
      where,
      select: appointmentSelect,
      orderBy: { scheduledAt: 'desc' },
      skip,
      take: limit,
    }),
  ]);

  return {
    appointments,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(Math.ceil(total / limit), 1),
    },
  };
};

export const getAppointmentById = async (id, user) => {
  const appointment = await prisma.appointment.findUnique({
    where: { id },
    select: appointmentSelect,
  });
  if (!appointment) throw httpError(404, 'Appointment not found.');
  await assertCanAccessAppointment(appointment, user);
  return appointment;
};

export const rescheduleAppointment = async (id, data, user) => {
  const existing = await prisma.appointment.findUnique({
    where: { id },
    select: { id: true, patientId: true, status: true },
  });
  if (!existing) throw httpError(404, 'Appointment not found.');

  if (user.role === 'PATIENT') {
    const ownProfile = await getPatientProfileByUserId(user.id);
    if (existing.patientId !== ownProfile.id) {
      throw httpError(403, 'You do not have permission to reschedule this appointment.');
    }
  }

  if (['CANCELLED', 'COMPLETED', 'NO_SHOW'].includes(existing.status)) {
    throw httpError(400, `Cannot reschedule an appointment with status ${existing.status}.`);
  }

  const scheduledAt = new Date(data.scheduledAt);
  if (Number.isNaN(scheduledAt.getTime())) throw httpError(400, 'Invalid scheduledAt date.');
  if (scheduledAt < new Date()) throw httpError(400, 'scheduledAt must be in the future.');

  return prisma.appointment.update({
    where: { id },
    data: {
      scheduledAt,
      ...(data.durationMinutes !== undefined ? { durationMinutes: data.durationMinutes } : {}),
      ...(data.reason !== undefined ? { reason: data.reason } : {}),
      status: 'SCHEDULED',
      cancellationReason: null,
    },
    select: appointmentSelect,
  });
};

export const cancelAppointment = async (id, data, user) => {
  const existing = await prisma.appointment.findUnique({
    where: { id },
    select: { id: true, patientId: true, status: true },
  });
  if (!existing) throw httpError(404, 'Appointment not found.');

  if (user.role === 'PATIENT') {
    const ownProfile = await getPatientProfileByUserId(user.id);
    if (existing.patientId !== ownProfile.id) {
      throw httpError(403, 'You do not have permission to cancel this appointment.');
    }
  }

  if (existing.status === 'CANCELLED') throw httpError(400, 'Appointment is already cancelled.');
  if (existing.status === 'COMPLETED') throw httpError(400, 'Completed appointments cannot be cancelled.');

  return prisma.appointment.update({
    where: { id },
    data: {
      status: 'CANCELLED',
      cancellationReason: data.cancellationReason,
    },
    select: appointmentSelect,
  });
};
