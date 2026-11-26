export const TEST_DEMO_STARTING_TOKENS = 1_000;

export function isTestDemoEnabled(environment: NodeJS.ProcessEnv = process.env) {
  return environment.NODE_ENV !== "production" && environment.DEMO_SIGNUP_ENABLED === "true";
}
