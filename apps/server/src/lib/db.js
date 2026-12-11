import { PrismaClient } from '../generated/prisma';
import { config } from '../config';
import { invariant } from './utils';
invariant(config, 'config must be present');
export {};
const globalForPrisma = globalThis;
export const prisma = globalForPrisma.prisma ||
    new PrismaClient({
        datasourceUrl: config.databaseUrl,
    });
if (process.env.NODE_ENV !== 'production') {
    globalForPrisma.prisma = prisma;
}
export const PRISMA_ERROR_CODES = {
    NOT_FOUND: 'P1003',
};
