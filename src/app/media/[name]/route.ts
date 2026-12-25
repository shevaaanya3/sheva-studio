import { NextResponse } from "next/server";
import { backend } from "@/lib/config";
import { publicClient, sessionClient } from "@/lib/supabase";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ name: string }> },
) {
  const { name } = await params;
  if (!backend() || !/^[a-f0-9-]+\.(pdf|jpg|png|webp)$/.test(name))
    return new Response(null, { status: 404 });
  const path = "/media/" + name;
  const db = publicClient();
  const published = name.endsWith(".pdf")
    ? await db.from("profile").select("id").eq("cv", path).limit(1)
    : await db
        .from("projects")
        .select("id")
        .eq("state", "published")
        .eq("cover", path)
        .limit(1);
  let client = db;
  if (!published.data?.length) {
    client = await sessionClient();
    const {
      data: { user },
    } = await client.auth.getUser();
    if (user?.app_metadata.portfolio_admin !== true)
      return new Response(null, { status: 404 });
  }
  const { data, error } = await client.storage
    .from("portfolio")
    .createSignedUrl(name, 60);
  if (error) return new Response(null, { status: 404 });
  return NextResponse.redirect(data.signedUrl, {
    status: 307,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
