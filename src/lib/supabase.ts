import { createClient } from "@supabase/supabase-js";
const { VITE_SUPABASE_URL: url, VITE_SUPABASE_ANON_KEY: key } = import.meta.env;
const storageKey = url
  ? "sb-" + new URL(url).hostname.split(".")[0] + "-auth-token"
  : "";
export const cloud =
  url && key ? createClient(url, key, { auth: { storageKey } }) : null;
export async function closeSession() {
  if (!cloud) return;
  try {
    await Promise.race([
      cloud.auth.signOut({ scope: "local" }),
      new Promise((resolve) => setTimeout(resolve, 4000)),
    ]);
  } finally {
    localStorage.removeItem(storageKey);
    localStorage.removeItem(storageKey + "-code-verifier");
    localStorage.removeItem(storageKey + "-user");
  }
}
export async function googleAvailable() {
  if (!cloud) return false;
  try {
    const res = await fetch(url + "/auth/v1/settings", {
      headers: { apikey: key },
      signal: AbortSignal.timeout(5000),
    });
    return res.ok && (await res.json()).external?.google === true;
  } catch {
    return false;
  }
}
