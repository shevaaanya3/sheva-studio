import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
assert.equal(
  url,
  "http://127.0.0.1:54321",
  "This runner requires local Supabase.",
);
const app = process.env.NEXT_PUBLIC_SITE_URL || "http://127.0.0.1:3318";
assert.ok(["127.0.0.1", "localhost"].includes(new URL(app).hostname));
const client = (key) =>
  createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
const admin = client(process.env.LOCAL_TEST_SERVICE_KEY);
const anon = client(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
const userIds = [];
const slug = "rls-" + randomUUID();
let projectId;
async function account(editor) {
  const email = randomUUID() + "@portfolio.test";
  const password = randomUUID() + randomUUID();
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    app_metadata: { portfolio_admin: editor },
  });
  if (error) throw error;
  userIds.push(data.user.id);
  return { email, password };
}
try {
  const editor = await account(true);
  const member = await account(false);
  const ordinary = client(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
  const login = await ordinary.auth.signInWithPassword(member);
  if (login.error) throw login.error;
  const source = await anon
    .from("projects")
    .select(
      "title,discipline,category,summary,role,year,kind,cover,alt,sections",
    )
    .limit(1)
    .single();
  if (source.error) throw source.error;
  const draft = { ...source.data, slug, state: "draft" };
  const insert = await admin
    .from("projects")
    .insert(draft)
    .select("id")
    .single();
  if (insert.error) throw insert.error;
  projectId = insert.data.id;
  for (const reader of [anon, ordinary]) {
    const read = await reader.from("projects").select("id").eq("id", projectId);
    assert.ifError(read.error);
    assert.deepEqual(read.data, []);
    const write = await reader
      .from("projects")
      .insert({ ...draft, slug: slug + "-denied" });
    assert.equal(write.error?.code, "42501");
    const objectKey = randomUUID() + ".png";
    const denied = await reader.storage
      .from("portfolio")
      .upload(objectKey, Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), {
        contentType: "image/png",
      });
    if (!denied.error)
      await admin.storage.from("portfolio").remove([objectKey]);
    assert.ok(
      denied.error,
      "Public and ordinary accounts cannot upload objects",
    );
    const deletion = await reader
      .from("projects")
      .delete()
      .eq("id", projectId)
      .select("id");
    assert.ok(
      deletion.error?.code === "42501" ||
        (!deletion.error && deletion.data.length === 0),
    );
    const update = await reader
      .from("projects")
      .update({ state: "published" })
      .eq("id", projectId)
      .select("id");
    assert.ok(
      update.error?.code === "42501" ||
        (!update.error && update.data.length === 0),
    );
  }
  console.log(
    "Live RLS passed for anonymous and ordinary authenticated users.",
  );
  const run = spawn(
    process.execPath,
    [
      "node_modules/@playwright/test/cli.js",
      "test",
      "--config",
      "playwright.cms.config.ts",
    ],
    {
      stdio: "inherit",
      env: {
        ...process.env,
        LOCAL_TEST_SERVICE_KEY: "",
        TEST_BASE_URL: app,
        CMS_EDITOR_EMAIL: editor.email,
        CMS_EDITOR_PASSWORD: editor.password,
      },
    },
  );
  const [exitCode] = await once(run, "close");
  assert.equal(exitCode, 0, "CMS browser test failed");
} finally {
  if (projectId) {
    const { error } = await admin.from("projects").delete().eq("id", projectId);
    if (error) throw error;
  }
  for (const id of userIds) {
    const { error } = await admin.auth.admin.deleteUser(id);
    if (error) throw error;
  }
}
