import prisma from '../config/db.js';

const recordSelect = {
  id: true,
  patientId: true,
  doctorId: true,
  appointmentId: true,
  diagnosis: true,
  symptoms: true,
  clinicalNotes: true,
  treatmentPlan: true,
  followUpDate: true,
  createdAt: true,
  updatedAt: true,
  patient: {
    select: {
      id: true,
      userId: true,
      firstName: true,
      lastName: true,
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
  appointment: {
    select: {
      id: true,
      scheduledAt: true,
      status: true,
      reason: true,
    },
  },
};

const httpError = (statusCode, message) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

const getPatientProfileByUserId = async (userId) => {
  const profile = await prisma.patientProfile.findUnique({
    where: { userId },
    select: { id: true, userId: true },
  });
  if (!profile) throw httpError(404, 'Patient profile not found for this user.');
  return profile;
};

const getDoctorProfileByUserId = async (userId) => {
  const profile = await prisma.staffProfile.findUnique({
    where: { userId },
    select: { id: true, userId: true, user: { select: { role: true, isActive: true } } },
  });
  if (!profile) throw httpError(404, 'Staff profile not found for this user.');
  if (profile.user.role !== 'DOCTOR') throw httpError(403, 'Only doctors can perform this action.');
  if (!profile.user.isActive) throw httpError(403, 'Doctor account is inactive.');
  return profile;
};

const ensurePatientExists = async (patientId) => {
  const patient = await prisma.patientProfile.findUnique({
    where: { id: patientId },
    select: { id: true, userId: true },
  });
  if (!patient) throw httpError(404, 'Patient not found.');
  return patient;
};

const assertCanAccessPatientRecords = async (patientId, user) => {
  if (user.role !== 'PATIENT') return true;
  const own = await getPatientProfileByUserId(user.id);
  if (own.id !== patientId) throw httpError(403, 'You do not have permission to access these records.');
  return true;
};

const formatSoap = (soap) => {
  if (!soap || typeof soap !== 'object') return null;
  const cleaned = {
    subjective: soap.subjective?.trim() || '',
    objective: soap.objective?.trim() || '',
    assessment: soap.assessment?.trim() || '',
    plan: soap.plan?.trim() || '',
  };
  const hasAny = Object.values(cleaned).some(Boolean);
  return hasAny ? cleaned : null;
};

const soapToText = (soap) => {
  const s = formatSoap(soap);
  if (!s) return null;
  return JSON.stringify({ type: 'SOAP', ...s });
};

const maybeParseSoap = (clinicalNotes) => {
  if (typeof clinicalNotes !== 'string') return null;
  try {
    const parsed = JSON.parse(clinicalNotes);
    if (parsed && parsed.type === 'SOAP') {
      const { subjective = '', objective = '', assessment = '', plan = '' } = parsed;
      return { subjective, objective, assessment, plan };
    }
  } catch (_e) {
    // plain text notes
  }
  return null;
};

const withSoap = (record) => {
  if (!record) return record;
  return { ...record, soap: maybeParseSoap(record.clinicalNotes) };
};

export const createRecord = async (patientId, data, user) => {
  await ensurePatientExists(patientId);
  const doctor = await getDoctorProfileByUserId(user.id);

  if (data.appointmentId) {
    const appt = await prisma.appointment.findUnique({
      where: { id: data.appointmentId },
      select: { id: true, patientId: true, doctorId: true },
    });
    if (!appt) throw httpError(404, 'Appointment not found.');
    if (appt.patientId !== patientId) throw httpError(400, 'Appointment does not belong to this patient.');
    if (appt.doctorId && appt.doctorId !== doctor.id) {
      throw httpError(403, 'This appointment is assigned to a different doctor.');
    }
  }

  const soap = formatSoap(data.soap);
  const clinicalNotes = soapToText(soap) ?? data.clinicalNotes ?? null;

  try {
    const record = await prisma.medicalRecord.create({
      data: {
        patientId,
        doctorId: doctor.id,
        appointmentId: data.appointmentId ?? null,
        diagnosis: data.diagnosis ?? soap?.assessment ?? null,
        symptoms: data.symptoms ?? soap?.subjective ?? null,
        clinicalNotes,
        treatmentPlan: data.treatmentPlan ?? soap?.plan ?? null,
        followUpDate: data.followUpDate ? new Date(data.followUpDate) : null,
      },
      select: recordSelect,
    });
    return withSoap(record);
  } catch (error) {
    if (error.code === 'P2002') throw httpError(409, 'A medical record already exists for this appointment.');
    throw error;
  }
};

export const listPatientRecords = async (patientId, user, query = {}) => {
  await ensurePatientExists(patientId);
  await assertCanAccessPatientRecords(patientId, user);

  const page = Math.min(Math.max(Number.parseInt(query.page, 10) || 1, 1), 10000);
  const limit = Math.min(Math.max(Number.parseInt(query.limit, 10) || 20, 1), 100);
  const skip = (page - 1) * limit;
  const where = { patientId };

  const [total, records] = await prisma.$transaction([
    prisma.medicalRecord.count({ where }),
    prisma.medicalRecord.findMany({
      where,
      select: recordSelect,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
  ]);

  return {
    records: records.map(withSoap),
    pagination: { total, page, limit, totalPages: Math.max(Math.ceil(total / limit), 1) },
  };
};

export const getRecordById = async (recordId, user) => {
  const record = await prisma.medicalRecord.findUnique({
    where: { id: recordId },
    select: recordSelect,
  });
  if (!record) throw httpError(404, 'Medical record not found.');
  await assertCanAccessPatientRecords(record.patientId, user);
  return withSoap(record);
};

export const updateRecord = async (recordId, data, user) => {
  const doctor = await getDoctorProfileByUserId(user.id);
  const existing = await prisma.medicalRecord.findUnique({
    where: { id: recordId },
    select: recordSelect,
  });
  if (!existing) throw httpError(404, 'Medical record not found.');

  const soap = formatSoap(data.soap);
  const remarks = data.followUpRemarks ?? data.remarks;
  let clinicalNotes = data.clinicalNotes;
  if (soap) clinicalNotes = soapToText(soap);
  if (remarks) {
    const base = clinicalNotes ?? existing.clinicalNotes ?? '';
    const stamp = new Date().toISOString();
    const entry = `[Follow-up remark ${stamp}] ${remarks}`;
    clinicalNotes = base ? `${base}\n\n${entry}` : entry;
  }

  const updateData = {};
  if (data.symptoms !== undefined) updateData.symptoms = data.symptoms;
  if (data.diagnosis !== undefined) updateData.diagnosis = data.diagnosis;
  if (clinicalNotes !== undefined) updateData.clinicalNotes = clinicalNotes;
  if (data.treatmentPlan !== undefined) updateData.treatmentPlan = data.treatmentPlan;
  if (data.followUpDate !== undefined) {
    updateData.followUpDate = data.followUpDate ? new Date(data.followUpDate) : null;
  }

  // If SOAP was provided, also map missing top-level fields for convenience
  if (soap) {
    if (data.symptoms === undefined && soap.subjective) updateData.symptoms = soap.subjective;
    if (data.diagnosis === undefined && soap.assessment) updateData.diagnosis = soap.assessment;
    if (data.treatmentPlan === undefined && soap.plan) updateData.treatmentPlan = soap.plan;
  }

  if (Object.keys(updateData).length === 0) throw httpError(400, 'No valid fields to update.');

  const previousData = {
    symptoms: existing.symptoms,
    diagnosis: existing.diagnosis,
    clinicalNotes: existing.clinicalNotes,
    treatmentPlan: existing.treatmentPlan,
    followUpDate: existing.followUpDate,
  };

  const record = await prisma.$transaction(async (tx) => {
    const updated = await tx.medicalRecord.update({
      where: { id: recordId },
      data: updateData,
      select: recordSelect,
    });

    await tx.medicalRecordAmendment.create({
      data: {
        medicalRecordId: recordId,
        amendedById: doctor.id,
        reason: data.amendmentReason || (remarks ? 'Follow-up remarks added' : 'Medical record updated'),
        previousData,
        amendedData: updateData,
      },
    });

    return updated;
  });

  return withSoap(record);
};
