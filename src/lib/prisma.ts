import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createClient() {
  // Prisma 7 requires an explicit driver adapter; there is no built-in engine
  // connection any more.
  const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createClient();

// Dev hot-reload would otherwise open a new pool on every file change.
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
