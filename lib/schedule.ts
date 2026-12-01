export type MarketRound = "ROUND_1" | "ROUND_2" | "ROUND_3" | "ROUND_4";

export const marketRounds: Array<{
  id: MarketRound;
  label: string;
  betting: string;
  result: string;
  opensAt: number;
  closesAt: number;
  resultAt: number;
}> = [
  { id: "ROUND_1", label: "Round 1", betting: "06:00 AM–11:45 AM", result: "12:00 PM (noon)", opensAt: 360, closesAt: 705, resultAt: 720 },
  { id: "ROUND_2", label: "Round 2", betting: "12:00 PM–02:45 PM", result: "03:00 PM", opensAt: 720, closesAt: 885, resultAt: 900 },
  { id: "ROUND_3", label: "Round 3", betting: "03:00 PM–05:45 PM", result: "06:00 PM", opensAt: 900, closesAt: 1065, resultAt: 1080 },
  { id: "ROUND_4", label: "Round 4", betting: "06:00 PM–10:10 PM", result: "10:10 PM", opensAt: 1080, closesAt: 1330, resultAt: 1330 },
];

export function getIstScheduleTime(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return {
    drawDate: new Date(Date.UTC(Number(values.year), Number(values.month) - 1, Number(values.day))),
    minuteOfDay: Number(values.hour) * 60 + Number(values.minute),
  };
}

export function getMarketRound(round: string) {
  return marketRounds.find((item) => item.id === round);
}

export function getMarketRoundLabel(round: string) {
  return getMarketRound(round)?.label
    ?? (round === "MORNING" ? "Morning (legacy)" : round === "EVENING" ? "Evening (legacy)" : "Unknown round");
}

export function isBettingOpen(round: MarketRound, minuteOfDay: number) {
  const schedule = getMarketRound(round);
  return Boolean(schedule && minuteOfDay >= schedule.opensAt && minuteOfDay < schedule.closesAt);
}

export function getOpenBettingRound(minuteOfDay: number): MarketRound | null {
  return marketRounds.find(({ id }) => isBettingOpen(id, minuteOfDay))?.id ?? null;
}

export function isCorrectionOpen(round: MarketRound, minuteOfDay: number) {
  const schedule = getMarketRound(round);
  return Boolean(
    schedule
    && round !== "ROUND_4"
    && minuteOfDay >= schedule.closesAt
    && minuteOfDay < schedule.resultAt,
  );
}

export function isResultTime(round: MarketRound, minuteOfDay: number) {
  const schedule = getMarketRound(round);
  return Boolean(schedule && minuteOfDay >= schedule.resultAt);
}
