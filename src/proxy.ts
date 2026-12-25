import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";
import { backend } from "@/lib/config";
export async function proxy(request: NextRequest) {
  const config = backend();
  let response = NextResponse.next({ request });
  if (!config) return response;
  const db = createServerClient(config.url, config.key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(updates) {
        updates.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        updates.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });
  await db.auth.getUser();
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
export const config = { matcher: ["/admin/:path*"] };
