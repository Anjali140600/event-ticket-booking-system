import bcrypt from 'bcrypt';
import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';

import { prisma } from '../../infrastructure/database.js';
import { seedAdmin } from './admin-seed.js';

describe('seedAdmin', () => {
  it('creates or updates exactly one administrator for configured credentials', async () => {
    const email = `  ADMIN.${randomUUID()}@Example.COM  `;
    const normalizedEmail = email.trim().toLowerCase();

    await seedAdmin({ email, password: 'first-secure-password' });
    await seedAdmin({ email, password: 'updated-secure-password' });

    const admins = await prisma.user.findMany({
      where: { email: normalizedEmail },
    });
    expect(admins).toHaveLength(1);
    expect(admins[0]?.role).toBe('ADMIN');
    await expect(
      bcrypt.compare('updated-secure-password', admins[0]!.passwordHash),
    ).resolves.toBe(true);
  });
});
