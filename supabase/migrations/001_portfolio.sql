begin;
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated;
create function private.is_portfolio_admin() returns boolean
language sql stable security definer set search_path = '' as $$
 select exists(select 1 from auth.users where id = (select auth.uid())
   and raw_app_meta_data -> 'portfolio_admin' = 'true'::jsonb);
$$;
revoke all on function private.is_portfolio_admin() from public;
grant execute on function private.is_portfolio_admin() to authenticated, anon;

create table public.categories (name text primary key check(length(trim(name)) between 1 and 100));
create table public.media (
 filename text primary key check(filename ~ '^[a-f0-9-]+\.(jpg|png|webp|pdf)$'),
 label text not null, created_at timestamptz not null default now()
);
create table public.projects (
 id uuid primary key default gen_random_uuid(),
 slug text not null unique check(slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
 title text not null, discipline text not null check(discipline in ('creative','product','playground')),
 category text not null references public.categories(name) on update cascade,
 summary text not null, role text not null, year integer not null check(year between 1900 and 2200),
 kind text not null, cover text not null check(cover ~ '^/(art/[a-z0-9-]+\.webp|media/[a-f0-9-]+\.(webp|jpg|png))$'),
 cover_key text generated always as (case when left(cover,7)='/media/' then substr(cover,8) end) stored references public.media(filename),
 alt text not null, featured boolean not null default false, position integer not null default 0 check(position between 0 and 99999),
 state text not null default 'draft' check(state in ('draft','published')),
 sections jsonb not null check(jsonb_typeof(sections)='array' and jsonb_array_length(sections) between 1 and 40), credits text not null default ''
);
create index on public.projects(state,position,slug);
create table public.profile (
 id integer primary key check(id=1), name text not null, intro text not null, bio text not null,
 email text not null default '', linkedin text not null default '', cv text not null default '' check(cv='' or cv ~ '^/media/[a-f0-9-]+\.pdf$'),
 cv_key text generated always as (case when cv<>'' then substr(cv,8) end) stored references public.media(filename)
);
alter table public.categories enable row level security;
alter table public.media enable row level security;
alter table public.projects enable row level security;
alter table public.profile enable row level security;
revoke all on public.categories, public.media, public.projects, public.profile from anon, authenticated;
grant select on public.projects, public.profile to anon, authenticated;
grant select,insert,update,delete on public.categories, public.media, public.projects to authenticated;
grant update on public.profile to authenticated;
create policy published on public.projects for select to anon,authenticated using (state='published');
create policy profile_read on public.profile for select to anon,authenticated using (true);
create policy project_admin on public.projects for all to authenticated using ((select private.is_portfolio_admin())) with check ((select private.is_portfolio_admin()));
create policy profile_admin on public.profile for update to authenticated using ((select private.is_portfolio_admin())) with check ((select private.is_portfolio_admin()));
create policy category_admin on public.categories for all to authenticated using ((select private.is_portfolio_admin())) with check ((select private.is_portfolio_admin()));
create policy media_admin on public.media for all to authenticated using ((select private.is_portfolio_admin())) with check ((select private.is_portfolio_admin()));

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('portfolio','portfolio',false,3145728,array['image/jpeg','image/png','image/webp','application/pdf']);
create policy portfolio_asset_read on storage.objects for select to anon,authenticated using (
 bucket_id='portfolio' and (exists(select 1 from public.projects p where p.state='published' and p.cover_key=storage.objects.name)
 or exists(select 1 from public.profile p where p.cv_key=storage.objects.name))
);
create policy portfolio_asset_admin_read on storage.objects for select to authenticated using(bucket_id='portfolio' and (select private.is_portfolio_admin()));
create policy portfolio_asset_upload on storage.objects for insert to authenticated with check(bucket_id='portfolio' and (select private.is_portfolio_admin()));
create policy portfolio_asset_remove on storage.objects for delete to authenticated using(bucket_id='portfolio' and (select private.is_portfolio_admin()) and not exists(select 1 from public.media m where m.filename=storage.objects.name));
insert into public.profile(id,name,intro,bio) values(1,'Sheva Meazza','I’m Sheva Meazza, a multidisciplinary designer connecting visual identity, digital products, and playful experiments.','I come to design through informatics and graphic design. I like the shift in perspective between a poster you notice from across the street and a small interface you use every day.');
commit;
