import { prisma } from '../src/infrastructure/database.js';
import { seedAdmin } from '../src/features/auth/admin-seed.js';

const email = process.env.ADMIN_EMAIL;
const password = process.env.ADMIN_PASSWORD;

if (!email || !password) {
  throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD are required.');
}

try {
  await seedAdmin({ email, password });
  console.log(`Administrator ready: ${email.trim().toLowerCase()}`);
} finally {
  await prisma.$disconnect();
}
