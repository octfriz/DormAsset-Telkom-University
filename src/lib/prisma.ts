import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

function isTransientConnectionError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const code = "code" in err ? String((err as { code?: unknown }).code ?? "") : "";
  const msg = "message" in err ? String((err as { message?: unknown }).message ?? "") : "";
  return (
    code === "P1017" ||
    code === "P1001" ||
    /closed|connection|reset|terminated/i.test(msg)
  );
}

/** Mengulang operasi Prisma satu kali bila koneksi idle Neon baru diputus pooler. */
export async function withPrismaRetry<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation();
  } catch (err) {
    if (!isTransientConnectionError(err)) {
      throw err;
    }
    await prisma.$disconnect().catch(() => {});
    await prisma.$connect().catch(() => {});
    return await operation();
  }
}
