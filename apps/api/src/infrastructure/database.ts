import { PrismaClient } from '@prisma/client';
import { config } from 'dotenv';

config({ quiet: true });

export const prisma = new PrismaClient();
