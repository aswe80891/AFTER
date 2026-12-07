-- Server-only world store. Account map is a JSON object keyed by authenticated UUID;
-- a CAS on revision prevents concurrent duplicate creation or lost updates.
create table if not exists public.after_world (
 id integer primary key check (id=1),
 revision bigint not null default 0 check (revision>=0),
 payload jsonb check (payload is null or (jsonb_typeof(payload->'accounts')='object' and jsonb_typeof(payload->'state'->'players')='object')),
 previous_payload jsonb,
 updated_at timestamptz not null default now()
);
alter table public.after_world enable row level security;
revoke all on public.after_world from public, anon, authenticated;
grant select, insert, update on public.after_world to service_role;
insert into public.after_world (id) values (1) on conflict (id) do nothing;
