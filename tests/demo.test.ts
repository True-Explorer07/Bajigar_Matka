import assert from "node:assert/strict";
import test from "node:test";
import { isTestDemoEnabled, TEST_DEMO_STARTING_TOKENS } from "../lib/demo";

test("demo accounts receive 1,000 testing coins", () => {
  assert.equal(TEST_DEMO_STARTING_TOKENS, 1_000);
});

test("demo access requires opt-in and an explicit testing environment", () => {
  assert.equal(isTestDemoEnabled({ NODE_ENV: "development", DEMO_SIGNUP_ENABLED: "true" }), true);
  assert.equal(isTestDemoEnabled({ NODE_ENV: "test", DEMO_SIGNUP_ENABLED: "true" }), true);
  assert.equal(isTestDemoEnabled({ NODE_ENV: "development", DEMO_SIGNUP_ENABLED: "false" }), false);
  assert.equal(isTestDemoEnabled({ NODE_ENV: "production", DEMO_SIGNUP_ENABLED: "true" }), false);
  assert.equal(isTestDemoEnabled({ NODE_ENV: "production", BAJIGAR_ENV: "testing", DEMO_SIGNUP_ENABLED: "true" }), true);
  assert.equal(isTestDemoEnabled({ NODE_ENV: "production", BAJIGAR_ENV: "production", DEMO_SIGNUP_ENABLED: "true" }), false);
  assert.equal(isTestDemoEnabled({ NODE_ENV: "development", BAJIGAR_ENV: "production", DEMO_SIGNUP_ENABLED: "true" }), false);
});
