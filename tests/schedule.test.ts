import assert from "node:assert/strict";
import test from "node:test";
import { getIstScheduleTime, getOpenBettingSession, isBettingOpen, isCorrectionOpen, isResultTime } from "../lib/schedule";

test("morning betting is open from 06:00 until 13:00 IST", () => {
  assert.equal(isBettingOpen("MORNING", 359), false);
  assert.equal(isBettingOpen("MORNING", 360), true);
  assert.equal(isBettingOpen("MORNING", 779), true);
  assert.equal(isBettingOpen("MORNING", 780), false);
});

test("evening betting is open from 13:30 until 21:00 IST", () => {
  assert.equal(isBettingOpen("EVENING", 809), false);
  assert.equal(isBettingOpen("EVENING", 810), true);
  assert.equal(isBettingOpen("EVENING", 1259), true);
  assert.equal(isBettingOpen("EVENING", 1260), false);
});

test("only the shared active session is open for both synchronized markets", () => {
  assert.equal(getOpenBettingSession(510), "MORNING");
  assert.equal(isBettingOpen("EVENING", 510), false);
  assert.equal(getOpenBettingSession(870), "EVENING");
  assert.equal(isBettingOpen("MORNING", 870), false);
  assert.equal(getOpenBettingSession(795), null);
});

test("correction and publication windows follow the configured IST boundaries", () => {
  assert.equal(isCorrectionOpen("MORNING", 780), true);
  assert.equal(isCorrectionOpen("MORNING", 809), true);
  assert.equal(isCorrectionOpen("MORNING", 810), false);
  assert.equal(isResultTime("MORNING", 809), false);
  assert.equal(isResultTime("MORNING", 810), true);
  assert.equal(isCorrectionOpen("EVENING", 1260), true);
  assert.equal(isCorrectionOpen("EVENING", 1289), true);
  assert.equal(isResultTime("EVENING", 1289), false);
  assert.equal(isResultTime("EVENING", 1290), true);
});

test("UTC timestamps are interpreted using the India Standard Time calendar", () => {
  const scheduleTime = getIstScheduleTime(new Date("2026-01-01T00:30:00.000Z"));
  assert.equal(scheduleTime.minuteOfDay, 360);
  assert.equal(scheduleTime.drawDate.toISOString(), "2026-01-01T00:00:00.000Z");
});
