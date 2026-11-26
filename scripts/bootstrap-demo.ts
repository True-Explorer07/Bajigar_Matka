import "dotenv/config";
import bcrypt from "bcryptjs";
import { db } from "../lib/db";
import { isTestDemoEnabled, TEST_DEMO_STARTING_TOKENS } from "../lib/demo";
import { createWalletPosting } from "../lib/ledger";

async function main() {
  if (!isTestDemoEnabled()) {
    throw new Error("Demo account bootstrap is available only when DEMO_SIGNUP_ENABLED=true outside production.");
  }
  const email = process.env.DEMO_EMAIL?.trim().toLowerCase();
  const password = process.env.DEMO_PASSWORD;
  if (!email || !password) throw new Error("Set DEMO_EMAIL and DEMO_PASSWORD before creating the demo login.");
  if (password.length < 8 || !/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password) || !/[^A-Za-z0-9]/.test(password)) {
    throw new Error("DEMO_PASSWORD must have at least 8 characters with lowercase, uppercase, numeric, and special characters.");
  }
  if (await db.user.findUnique({ where: { email } })) {
    throw new Error("An account already exists for DEMO_EMAIL. Demo bootstrap will not overwrite it.");
  }
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await db.$transaction(async (tx) => {
    const created = await tx.user.create({
      data: {
        email,
        passwordHash,
        name: process.env.DEMO_NAME?.trim() || "Demo Player",
        nickname: process.env.DEMO_NICKNAME?.trim() || "Demo_Player",
        isDemo: true,
        tokenBalance: TEST_DEMO_STARTING_TOKENS,
      },
      select: { id: true, email: true },
    });
    const transactionId = await createWalletPosting(tx, {
      userId: created.id,
      amount: TEST_DEMO_STARTING_TOKENS,
      reason: "Testing demo account grant",
      idempotencyKey: `demo-seed:${created.id}`,
      actorId: created.id,
    });
    await tx.ledgerEntry.create({
      data: {
        transactionId,
        userId: created.id,
        amount: TEST_DEMO_STARTING_TOKENS,
        balanceAfter: TEST_DEMO_STARTING_TOKENS,
        reason: "Testing demo account grant",
        idempotencyKey: `demo-seed:${created.id}`,
      },
    });
    await tx.auditEvent.create({
      data: {
        actorId: created.id,
        action: "DEMO_ACCOUNT_BOOTSTRAPPED",
        targetType: "User",
        targetId: created.id,
      },
    });
    return created;
  });
  console.log(`Demo login created for ${user.email}. The password is not logged.`);
}

main()
  .catch((error: unknown) => {
    console.error("Demo login bootstrap failed.", error);
    process.exitCode = 1;
  })
  .finally(async () => db.$disconnect());
