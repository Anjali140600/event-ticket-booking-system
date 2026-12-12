import bcrypt from 'bcrypt';
import { z } from 'zod';

import { prisma } from '../../infrastructure/database.js';

export interface AdminSeedInput {
  email: string;
  password: string;
}

const adminSeedSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().refine((password) => {
    const bytes = Buffer.byteLength(password, 'utf8');
    return bytes >= 8 && bytes <= 72;
  }),
});

export const seedAdmin = async (input: AdminSeedInput): Promise<void> => {
  const admin = adminSeedSchema.parse(input);
  const passwordHash = await bcrypt.hash(admin.password, 12);

  await prisma.user.upsert({
    where: { email: admin.email },
    create: {
      email: admin.email,
      passwordHash,
      role: 'ADMIN',
    },
    update: {
      passwordHash,
      role: 'ADMIN',
    },
  });
};
