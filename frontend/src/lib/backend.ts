import { createClient } from "@aws-amplifygen3/backend-client-js";

// Amplify injects these public values at build time; local development uses
// VITE_AMPLIFY_BACKEND_* values from .env.local.
const url = import.meta.env.VITE_AMPLIFY_BACKEND_URL;
const key = import.meta.env.VITE_AMPLIFY_BACKEND_PUBLISHABLE_KEY;
export const backendConfigured = Boolean(url && key);

export function createBackendClient() {

  if (!url || !key) {
    throw new Error("AWS Amplify backend URL and publishable key are required.");
  }

  return createClient(url, key, { auth: { authMode: "token", sessionStore: "localStorage" } });
}

let client: ReturnType<typeof createBackendClient> | undefined;
// Delay initialization so a missing deployment setting can show a useful page.
export const backend = new Proxy({} as ReturnType<typeof createBackendClient>, {
  get(_target, property) {
    client ??= createBackendClient();
    const value = Reflect.get(client, property);
    return typeof value === "function" ? value.bind(client) : value;
  },
});
