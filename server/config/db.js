const { PrismaClient } = require('@prisma/client');

let prisma;

if (process.env.NODE_ENV === 'production') {
  prisma = new PrismaClient();
} else {
  // In development, reuse the existing PrismaClient across hot reloads
  // to avoid exhausting database connections
  if (!global.__prismaClient) {
    global.__prismaClient = new PrismaClient({
      log: ['warn', 'error'],
    });
  }
  prisma = global.__prismaClient;
}

module.exports = prisma;
