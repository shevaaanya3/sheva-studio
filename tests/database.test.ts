import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { projectSchema, profileSchema } from "../src/lib/model";
import edition from "../src/data/edition.json";

test("migration, seed, publication policies and media references", async () => {
  const db = new PGlite();
  try {
    // Supabase supplies these schemas and roles. The portfolio migration is run unchanged.
    await db.exec(`create role anon; create role authenticated;
 create schema auth; create schema storage;
 create table auth.users(id uuid primary key, raw_app_meta_data jsonb);
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub', true),'')::uuid$$;
 create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(bucket_id text,name text);alter table storage.objects enable row level security;
 grant usage on schema storage,auth to anon,authenticated;
 grant select on storage.objects to anon,authenticated;
 grant insert,delete on storage.objects to authenticated;`);
    await db.exec(
      await readFile("supabase/migrations/001_portfolio.sql", "utf8"),
    );
    await db.exec(await readFile("supabase/seed.sql", "utf8"));
    const rows = await db.query(
      "select * from public.projects order by position",
    );
    assert.deepEqual(
      rows.rows.map((r) => projectSchema.parse(r)),
      edition.projects,
    );
    assert.deepEqual(
      profileSchema.parse(
        (await db.query("select * from public.profile")).rows[0],
      ),
      edition.profile,
    );
    await db.exec(`insert into auth.users values('00000000-0000-4000-8000-000000000010','{"portfolio_admin":true}');
 set role authenticated;set request.jwt.claim.sub='00000000-0000-4000-8000-000000000010';
 insert into public.categories values('Research');
 update public.categories set name='Identity' where name='Visual identity';
 update public.projects set state='draft',featured=false,position=20 where slug='off-form';
 insert into storage.objects values ('portfolio','aaaaaaaa.jpg');
 insert into public.media values ('aaaaaaaa.jpg','Draft cover',now());
 update public.projects set cover='/media/aaaaaaaa.jpg' where slug='off-form';`);
    assert.equal(
      (
        await db.query<{ category: string }>(
          "select category from projects where slug='off-form'",
        )
      ).rows[0].category,
      "Identity",
    );
    await assert.rejects(
      db.exec("delete from media where filename='aaaaaaaa.jpg'"),
    );
    await db.exec("reset role;set role anon");
    assert.equal((await db.query("select * from projects")).rows.length, 4);
    assert.equal(
      (await db.query("select * from storage.objects")).rows.length,
      0,
    );
    await assert.rejects(db.exec("delete from projects"));
    await db.exec(
      "reset role;set role authenticated;set request.jwt.claim.sub='00000000-0000-4000-8000-000000000011'",
    );
    assert.equal(
      (await db.query("update projects set title='Change' returning id")).rows
        .length,
      0,
    );
    await assert.rejects(
      db.exec("insert into categories values ('Unauthorized')"),
    );
    await db.exec(
      "set request.jwt.claim.sub='00000000-0000-4000-8000-000000000010';update projects set state='published' where slug='off-form';reset role;set role anon",
    );
    assert.equal(
      (await db.query("select * from storage.objects")).rows.length,
      1,
    );
  } finally {
    await db.close();
  }
});
