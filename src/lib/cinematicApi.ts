import { supabase } from "@/integrations/supabase/client";

export async function invokeCinematicDirector<T>(body: Record<string, unknown>, signal?: AbortSignal): Promise<T> {
  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;
  if (!token) throw new Error("Your staff session has expired. Please sign in again.");
  const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/cinematic-media-analysis`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY, "Content-Type": "application/json" },
    body: JSON.stringify(body), signal,
  });
  const result = await response.json().catch(() => null) as { error?: string } & T;
  if (!response.ok) throw new Error(result?.error || `AI Director request failed (${response.status}).`);
  return result;
}
