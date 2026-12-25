import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { backend } from "./config";

export function publicClient() {
  const config = backend();
  if (!config) throw new Error("Database is offline");
  return createClient(config.url, config.key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
export async function sessionClient() {
  const config = backend();
  if (!config) throw new Error("Database is offline");
  const jar = await cookies();
  return createServerClient(config.url, config.key, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll(updates) {
        try {
          updates.forEach(({ name, value, options }) =>
            jar.set(name, value, options),
          );
        } catch {
          /* Server components read the session refreshed by the proxy. */
        }
      },
    },
  });
}
export async function requireAdmin() {
  if (!backend()) redirect("/admin/login");
  const db = await sessionClient();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user || user.app_metadata.portfolio_admin !== true)
    redirect("/admin/login");
  return db;
}
