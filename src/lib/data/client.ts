import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { databaseCredentials } from "../config";

/** Someone else changed the same thing first, or the value must be unique and is already taken. */
export class ConflictError extends Error {
  constructor(message: string) { super(message); this.name = "ConflictError"; }
}

let client: SupabaseClient | undefined;

/** Server-only client with the secret key. It must never be imported from a client component. */
export function supabase(): SupabaseClient {
  if (client) return client;
  const c = databaseCredentials();
  if (!c) throw new Error("Supabase is not configured");
  client = createClient(c.url, c.secretKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: {
      // Next.js must never cache database answers, and a stuck connection must not hang the page.
      fetch: (input, init) => fetch(input, { ...init, cache: "no-store", signal: AbortSignal.timeout(15_000) }),
    },
  });
  return client;
}

export async function rpc<T>(name: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase().rpc(name, args);
  if (!error) return data as T;
  if (error.code === "PT409" || error.code === "23505") throw new ConflictError(error.message);
  if (error.code === "PGRST202" || error.code === "42P01") throw new Error(`Supabase tables are missing. Run supabase/migrations in the SQL Editor first. (${error.message})`);
  throw new Error(`Supabase ${name} failed: ${error.code ?? ""} ${error.message}`.trim());
}
