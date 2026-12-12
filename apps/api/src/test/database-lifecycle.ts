import { afterAll } from 'vitest';

import { prisma } from '../infrastructure/database.js';

afterAll(async () => {
  await prisma.$disconnect();
});
