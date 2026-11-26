import assert from "node:assert/strict";
import test from "node:test";
import { isAllowedSameOrigin } from "../lib/origin";

test("development accepts the request origin when APP_URL is not configured", () => {
  assert.equal(isAllowedSameOrigin("http://127.0.0.1:3000", "http://127.0.0.1:3000", undefined, "development"), true);
});

test("development accepts localhost loopback aliases when APP_URL uses the other alias", () => {
  assert.equal(isAllowedSameOrigin("http://127.0.0.1:3000", "http://localhost:3000", "http://localhost:3000", "development"), true);
  assert.equal(isAllowedSameOrigin("http://localhost.attacker:3000", "http://localhost:3000", "http://localhost:3000", "development"), false);
});

test("production accepts only the configured application origin", () => {
  assert.equal(isAllowedSameOrigin("https://play.example.com", "http://internal:3000", "https://play.example.com", "production"), true);
  assert.equal(isAllowedSameOrigin("https://attacker.example", "https://attacker.example", undefined, "production"), false);
  assert.equal(isAllowedSameOrigin("https://attacker.example", "http://internal:3000", "https://play.example.com", "production"), false);
});

test("missing and malformed origins are rejected", () => {
  assert.equal(isAllowedSameOrigin(null, "http://localhost:3000", undefined, "development"), false);
  assert.equal(isAllowedSameOrigin("not-an-origin", "http://localhost:3000", undefined, "development"), false);
});
