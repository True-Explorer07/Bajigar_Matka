import assert from "node:assert/strict";
import test from "node:test";
import { balanceAfterDemoStake, parseDemoSession, TEST_DEMO_STARTING_TOKENS } from "../lib/demo-session";

test("demo wagers deduct stake for every selected market", () => {
  assert.equal(balanceAfterDemoStake(TEST_DEMO_STARTING_TOKENS, 51, 2), 898);
});

test("demo wagers reject invalid stakes and insufficient balances", () => {
  assert.throws(() => balanceAfterDemoStake(1_000, 50, 1), /whole-number stake/);
  assert.throws(() => balanceAfterDemoStake(1_000, 501, 2), /Not enough demo tokens/);
});

test("temporary demo sessions reject malformed stored data", () => {
  assert.equal(parseDemoSession(null), null);
  assert.equal(parseDemoSession("{invalid"), null);
  assert.equal(parseDemoSession(JSON.stringify({ user: { role: "ADMIN" }, predictions: [] })), null);
});
