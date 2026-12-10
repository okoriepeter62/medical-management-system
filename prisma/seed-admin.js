import 'dotenv/config';

import prisma from '../src/config/db.js';
import { hashPassword } from '../src/utils/password-util.js';

const seedAdmin = async () => {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  // Validate environment variables
  if (!email || !password) {
    throw new Error(
      'ADMIN_EMAIL and ADMIN_PASSWORD must be configured in your .env file.',
    );
  }

  if (password.length < 12) {
    throw new Error('Admin password must contain at least 12 characters.');
  }

  // Prevent accidental creation of another initial Admin
  const existingAdmin = await prisma.user.findFirst({
    where: {
      role: 'ADMIN',
    },
    select: {
      id: true,
      email: true,
    },
  });

  if (existingAdmin) {
    throw new Error(
      `An Admin account already exists (${existingAdmin.email}). No account was created.`,
    );
  }

  // Hash the password before saving it
  const passwordHash = await hashPassword(password);

  // Create the initial Admin account
  const admin = await prisma.user.create({
    data: {
      email,
      passwordHash,
      role: 'ADMIN',
      isActive: true,
    },

    select: {
      id: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
  });

  console.log('Initial Admin account created successfully.');
  console.log({
    id: admin.id,
    email: admin.email,
    role: admin.role,
    isActive: admin.isActive,
  });
};

seedAdmin()
  .catch((error) => {
    console.error('Admin seeding failed:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });