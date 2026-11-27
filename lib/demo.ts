export { TEST_DEMO_STARTING_TOKENS } from "./demo-session";

export function isDemoSignupEnabled(environment: NodeJS.ProcessEnv = process.env) {
  return environment.DEMO_SIGNUP_ENABLED === "true";
}
