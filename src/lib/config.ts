export type AppEnvironment = "development" | "staging" | "production";

export interface Config {
  apiUrl: string;
  appEnv: AppEnvironment;
  isStaging: boolean;
  isDev: boolean;
  devMode: boolean;
}

const rawEnv = (import.meta.env.VITE_APP_ENV as string | undefined) || (import.meta.env.MODE === "staging" ? "staging" : import.meta.env.DEV ? "development" : "production");
const appEnv: AppEnvironment =
  rawEnv === "staging" || rawEnv === "production" || rawEnv === "development"
    ? rawEnv
    : "staging";

const config: Config = {
  apiUrl: import.meta.env.VITE_API_BASE_URL ?? "http://127.0.0.1:8000",
  appEnv,
  isStaging: appEnv === "staging",
  isDev: import.meta.env.DEV,
  devMode: import.meta.env.VITE_DEV_MODE === "true",
};

export default config;
