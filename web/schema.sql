-- Apply once in a Supabase project with email authentication.
begin;
create table public.coach_events (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 created_at timestamptz not null default now(),
 kind text not null check(kind in ('profile','chat','practice')),
 body jsonb not null check(jsonb_typeof(body)='object' and octet_length(body::text)<=120000)
);
create index coach_history on public.coach_events(owner_id,created_at desc);
alter table public.coach_events enable row level security;
revoke all on public.coach_events from anon, authenticated, public;
grant select, delete on public.coach_events to authenticated;
grant insert(kind,body) on public.coach_events to authenticated;
create policy read_own on public.coach_events for select to authenticated using ((select auth.uid())=owner_id);
create policy save_own on public.coach_events for insert to authenticated with check ((select auth.uid())=owner_id);
create policy erase_own on public.coach_events for delete to authenticated using ((select auth.uid())=owner_id);
commit;
