import { config } from "dotenv";
import bcrypt from "bcryptjs";
import { UserRole } from "../generated/prisma/client";

config({ path: ".env.local" });
config();

let db: typeof import("../lib/db")["db"] | undefined;

async function main() {
  const database = (await import("../lib/db")).db;
  db = database;
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME?.trim();
  const nickname = process.env.ADMIN_NICKNAME?.trim();
  if (!email || !password || !name || !nickname) {
    throw new Error("Set ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME, and ADMIN_NICKNAME before bootstrapping.");
  }
  if (password.length < 12 || !/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password) || !/[^A-Za-z0-9]/.test(password)) {
    throw new Error("ADMIN_PASSWORD must be at least 12 characters with lowercase, uppercase, numeric, and special characters.");
  }
  if (await database.user.findUnique({ where: { email } })) {
    throw new Error("An account already exists for ADMIN_EMAIL. Admin bootstrap never overwrites an existing account.");
  }
  const passwordHash = await bcrypt.hash(password, 12);
  const admin = await database.user.create({
    data: {
      email,
      passwordHash,
      name,
      nickname,
      role: UserRole.ADMIN,
      emailVerifiedAt: new Date(),
    },
    select: { id: true, email: true },
  });
  await database.auditEvent.create({
    data: {
      actorId: admin.id,
      action: "ADMIN_BOOTSTRAPPED",
      targetType: "User",
      targetId: admin.id,
    },
  });
  console.log(`Admin account created for ${admin.email}. The password is not logged.`);
}

main()
  .catch((error: unknown) => {
    console.error("Admin bootstrap failed.", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (db) await db.$disconnect();
  });
