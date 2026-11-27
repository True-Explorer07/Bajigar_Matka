export type MarketSession = "MORNING" | "EVENING";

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

export function isBettingOpen(session: MarketSession, minuteOfDay: number) {
  return session === "MORNING"
    ? minuteOfDay >= 360 && minuteOfDay < 780
    : minuteOfDay >= 810 && minuteOfDay < 1260;
}

export function getOpenBettingSession(minuteOfDay: number): MarketSession | null {
  if (isBettingOpen("MORNING", minuteOfDay)) return "MORNING";
  if (isBettingOpen("EVENING", minuteOfDay)) return "EVENING";
  return null;
}

export function isCorrectionOpen(session: MarketSession, minuteOfDay: number) {
  return session === "MORNING"
    ? minuteOfDay >= 780 && minuteOfDay < 810
    : minuteOfDay >= 1260 && minuteOfDay < 1290;
}

export function isResultTime(session: MarketSession, minuteOfDay: number) {
  return session === "MORNING" ? minuteOfDay >= 810 : minuteOfDay >= 1290;
}
