"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { sessionClient, requireAdmin } from "@/lib/supabase";
import { backend } from "@/lib/config";
import { profileSchema, projectSchema } from "@/lib/model";

export type Result = { ok: boolean; message: string };
function failed(message: string): Result {
  return { ok: false, message };
}
function done(message: string): Result {
  revalidatePath("/", "layout");
  return { ok: true, message };
}
export async function signIn(_: Result, form: FormData): Promise<Result> {
  if (!backend()) return failed("Configure Supabase to enable sign-in.");
  const email = z.email().safeParse(form.get("email"));
  const password = form.get("password");
  if (!email.success || typeof password !== "string" || !password)
    return failed("Enter your email and password.");
  const db = await sessionClient();
  const { data, error } = await db.auth.signInWithPassword({
    email: email.data,
    password,
  });
  if (error || data.user?.app_metadata.portfolio_admin !== true) {
    if (data.session) await db.auth.signOut({ scope: "local" });
    return failed("Sign-in was unsuccessful for this editor account.");
  }
  redirect("/admin");
}
export async function signOut() {
  const db = await sessionClient();
  await db.auth.signOut({ scope: "local" });
  redirect("/admin/login");
}
export async function saveProject(
  value: unknown,
  creating: boolean,
): Promise<Result> {
  const db = await requireAdmin();
  const p = projectSchema.safeParse(value);
  if (!p.success) return failed(p.error.issues[0].message);
  const query = creating
    ? db.from("projects").insert(p.data)
    : db.from("projects").update(p.data).eq("id", p.data.id);
  const { error } = await query.select("id").single();
  return error
    ? failed(
        "Save failed. Check the unique slug, category and cover, then reload if the record changed.",
      )
    : done("Project saved.");
}
export async function deleteProject(id: string) {
  const db = await requireAdmin();
  const { error } = await db
    .from("projects")
    .delete()
    .eq("id", id)
    .select("id")
    .single();
  return error
    ? failed("Project could not be removed.")
    : done("Project deleted.");
}
export async function saveProfile(value: unknown) {
  const db = await requireAdmin();
  const p = profileSchema.safeParse(value);
  if (!p.success)
    return failed(
      p.error.issues.map((i) => i.path.join(".") + ": " + i.message).join(" "),
    );
  const { error } = await db
    .from("profile")
    .update(p.data)
    .eq("id", 1)
    .select("id")
    .single();
  return error ? failed("Profile could not be saved.") : done("Profile saved.");
}
export async function categoryAction(form: FormData) {
  const db = await requireAdmin();
  const original = String(form.get("original") || "");
  const name = String(form.get("name") || "").trim();
  const remove = form.get("intent") === "remove";
  if (!remove && (!name || name.length > 100))
    return failed("Enter a category of 1–100 characters.");
  const query = remove
    ? db.from("categories").delete().eq("name", original)
    : original
      ? db.from("categories").update({ name }).eq("name", original)
      : db.from("categories").insert({ name });
  const { error } = await query.select("name").single();
  return error
    ? failed(
        "Check for a duplicate name or projects still using this category.",
      )
    : done("Category updated.");
}
export async function uploadAsset(form: FormData) {
  const db = await requireAdmin();
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0 || file.size > 3 * 1024 * 1024)
    return failed("Choose a file of up to 3 MB.");
  const bytes = Buffer.from(await file.arrayBuffer());
  const formats = [
    {
      ext: "jpg",
      mime: "image/jpeg",
      valid: bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255])),
    },
    {
      ext: "png",
      mime: "image/png",
      valid: bytes
        .subarray(0, 8)
        .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
    },
    {
      ext: "webp",
      mime: "image/webp",
      valid:
        bytes.toString("ascii", 0, 4) === "RIFF" &&
        bytes.toString("ascii", 8, 12) === "WEBP",
    },
    {
      ext: "pdf",
      mime: "application/pdf",
      valid: bytes.toString("ascii", 0, 5) === "%PDF-",
    },
  ];
  const format = formats.find((f) => f.valid && file.type === f.mime);
  if (!format) return failed("Use a JPEG, PNG, WebP or PDF file.");
  const filename = crypto.randomUUID() + "." + format.ext;
  const bucket = db.storage.from("portfolio");
  const uploaded = await bucket.upload(filename, bytes, {
    contentType: format.mime,
    upsert: false,
  });
  if (uploaded.error)
    return failed("Upload failed. Check Storage configuration.");
  const { error } = await db
    .from("media")
    .insert({ filename, label: file.name.slice(0, 180) });
  if (error) {
    await bucket.remove([filename]);
    return failed("Media registration failed. Please retry.");
  }
  return done("Asset uploaded.");
}
export async function removeAsset(form: FormData) {
  const db = await requireAdmin();
  const file = String(form.get("filename") || "");
  if (!/^[a-f0-9-]+\.(pdf|jpg|webp|png)$/.test(file))
    return failed("Invalid asset.");
  const { error, data } = await db
    .from("media")
    .delete()
    .eq("filename", file)
    .select("filename,label")
    .maybeSingle();
  if (error)
    return failed(
      "Replace this asset in all projects or the profile before removal.",
    );
  const removed = await db.storage.from("portfolio").remove([file]);
  if (removed.error) {
    if (data) await db.from("media").insert(data);
    return failed("Storage removal failed. Retry from the media library.");
  }
  return done("Asset removed.");
}
