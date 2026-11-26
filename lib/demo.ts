export { TEST_DEMO_STARTING_TOKENS } from "./demo-session";

export function isTestDemoEnabled(environment: NodeJS.ProcessEnv = process.env) {
  const isProductionRuntime = environment.NODE_ENV === "production";
  const isProductionApplication = environment.BAJIGAR_ENV === "production";
  const isExplicitTestDeployment = environment.BAJIGAR_ENV === "testing";
  return environment.DEMO_SIGNUP_ENABLED === "true"
    && ((!isProductionRuntime && !isProductionApplication) || isExplicitTestDeployment);
}
