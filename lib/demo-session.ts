import { MAXIMUM_PREDICTION_STAKE, MINIMUM_PREDICTION_STAKE } from "./prediction-rules";

export const TEST_DEMO_STARTING_TOKENS = 1_000;
export const DEMO_SESSION_STORAGE_KEY = "bajigar.demo.session";

export type DemoSessionUser = {
  id: string;
  email: "";
  name: string;
  nickname: string;
  role: "USER";
  isDemo: true;
  emailVerified: false;
  tokenBalance: number;
};

export type DemoPrediction = {
  id: string;
  market: "DELHI_NCR" | "MUMBAI";
  session: "ROUND_1" | "ROUND_2" | "ROUND_3" | "ROUND_4" | "MORNING" | "EVENING";
  mode: "SINGLE" | "JODI";
  number: string;
  stake: number;
  status: "SIMULATED";
  createdAt: string;
};

export type DemoSession = {
  user: DemoSessionUser;
  predictions: DemoPrediction[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isDemoUser(value: unknown): value is DemoSessionUser {
  return isRecord(value)
    && typeof value.id === "string"
    && value.email === ""
    && typeof value.name === "string"
    && typeof value.nickname === "string"
    && value.role === "USER"
    && value.isDemo === true
    && value.emailVerified === false
    && typeof value.tokenBalance === "number"
    && Number.isSafeInteger(value.tokenBalance)
    && Number(value.tokenBalance) >= 0;
}

function isDemoPrediction(value: unknown): value is DemoPrediction {
  return isRecord(value)
    && typeof value.id === "string"
    && (value.market === "DELHI_NCR" || value.market === "MUMBAI")
    && ["ROUND_1", "ROUND_2", "ROUND_3", "ROUND_4", "MORNING", "EVENING"].includes(String(value.session))
    && (value.mode === "SINGLE" || value.mode === "JODI")
    && typeof value.number === "string"
    && typeof value.stake === "number"
    && Number.isSafeInteger(value.stake)
    && Number(value.stake) > 0
    && value.status === "SIMULATED"
    && typeof value.createdAt === "string";
}

export function parseDemoSession(serialized: string | null): DemoSession | null {
  if (!serialized) return null;
  try {
    const parsed: unknown = JSON.parse(serialized);
    if (!isRecord(parsed) || !isDemoUser(parsed.user) || !Array.isArray(parsed.predictions)) return null;
    const predictions = parsed.predictions.filter(isDemoPrediction);
    if (predictions.length !== parsed.predictions.length) return null;
    return { user: parsed.user, predictions };
  } catch {
    return null;
  }
}

export function balanceAfterDemoStake(balance: number, stake: number, marketCount: number) {
  if (!Number.isSafeInteger(balance) || balance < 0) throw new RangeError("Invalid demo token balance.");
  if (!Number.isSafeInteger(stake) || stake < MINIMUM_PREDICTION_STAKE || stake > MAXIMUM_PREDICTION_STAKE) {
    throw new RangeError(`Enter a whole-number stake between ${MINIMUM_PREDICTION_STAKE} and ${MAXIMUM_PREDICTION_STAKE}.`);
  }
  if (!Number.isSafeInteger(marketCount) || marketCount < 1 || marketCount > 2) {
    throw new RangeError("Select one or two markets.");
  }
  const totalStake = stake * marketCount;
  if (!Number.isSafeInteger(totalStake)) throw new RangeError("The selected stake is too large.");
  if (totalStake > balance) throw new Error("Not enough demo tokens for this selection.");
  return balance - totalStake;
}
