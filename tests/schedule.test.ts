import assert from "node:assert/strict";
import test from "node:test";
import { getIstScheduleTime, getMarketRoundLabel, getOpenBettingRound, isBettingOpen, isCorrectionOpen, isResultTime } from "../lib/schedule";

test("all four rounds open and close at their IST boundaries", () => {
  assert.equal(getOpenBettingRound(359), null);
  assert.equal(getOpenBettingRound(360), "ROUND_1");
  assert.equal(isBettingOpen("ROUND_1", 704), true);
  assert.equal(getOpenBettingRound(705), null);
  assert.equal(isBettingOpen("ROUND_1", 705), false);

  assert.equal(getOpenBettingRound(720), "ROUND_2");
  assert.equal(isBettingOpen("ROUND_2", 884), true);
  assert.equal(getOpenBettingRound(885), null);

  assert.equal(getOpenBettingRound(900), "ROUND_3");
  assert.equal(isBettingOpen("ROUND_3", 1064), true);
  assert.equal(getOpenBettingRound(1065), null);

  assert.equal(getOpenBettingRound(1080), "ROUND_4");
  assert.equal(isBettingOpen("ROUND_4", 1329), true);
  assert.equal(getOpenBettingRound(1330), null);
  assert.equal(isBettingOpen("ROUND_4", 1330), false);
});

test("the first three rounds have correction windows; round four has none", () => {
  assert.equal(isCorrectionOpen("ROUND_1", 705), true);
  assert.equal(isResultTime("ROUND_1", 719), false);
  assert.equal(isResultTime("ROUND_1", 720), true);
  assert.equal(isCorrectionOpen("ROUND_2", 885), true);
  assert.equal(isResultTime("ROUND_2", 900), true);
  assert.equal(isCorrectionOpen("ROUND_3", 1065), true);
  assert.equal(isResultTime("ROUND_3", 1080), true);
  assert.equal(isCorrectionOpen("ROUND_4", 1330), false);
  assert.equal(isResultTime("ROUND_4", 1329), false);
  assert.equal(isResultTime("ROUND_4", 1330), true);
});

test("legacy results and new rounds have readable labels", () => {
  assert.equal(getMarketRoundLabel("ROUND_2"), "Round 2");
  assert.equal(getMarketRoundLabel("MORNING"), "Morning (legacy)");
});

test("UTC timestamps are interpreted using the India Standard Time calendar", () => {
  const scheduleTime = getIstScheduleTime(new Date("2026-01-01T00:30:00.000Z"));
  assert.equal(scheduleTime.minuteOfDay, 360);
  assert.equal(scheduleTime.drawDate.toISOString(), "2026-01-01T00:00:00.000Z");
});
