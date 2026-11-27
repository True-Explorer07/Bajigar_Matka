import assert from "node:assert/strict";
import test from "node:test";
import { isDemoSignupEnabled, TEST_DEMO_STARTING_TOKENS } from "../lib/demo";

test("demo accounts receive 1,000 testing coins", () => {
  assert.equal(TEST_DEMO_STARTING_TOKENS, 1_000);
});

test("demo access requires opt-in in every runtime environment", () => {
  assert.equal(isDemoSignupEnabled({ NODE_ENV: "development", DEMO_SIGNUP_ENABLED: "true" }), true);
  assert.equal(isDemoSignupEnabled({ NODE_ENV: "test", DEMO_SIGNUP_ENABLED: "true" }), true);
  assert.equal(isDemoSignupEnabled({ NODE_ENV: "production", DEMO_SIGNUP_ENABLED: "true" }), true);
  assert.equal(isDemoSignupEnabled({ NODE_ENV: "production", DEMO_SIGNUP_ENABLED: "false" }), false);
  assert.equal(isDemoSignupEnabled({ NODE_ENV: "production" }), false);
});
