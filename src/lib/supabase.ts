import { createClient } from "@supabase/supabase-js";
const { VITE_SUPABASE_URL: url, VITE_SUPABASE_ANON_KEY: key } = import.meta.env;
export const cloud = url && key ? createClient(url, key) : null;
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
