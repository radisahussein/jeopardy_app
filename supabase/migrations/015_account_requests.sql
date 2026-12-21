-- Sign-ups are off, so the public homepage collects requests and the owner adds each person by hand.
-- Visitors are signed out, so anon may insert and nothing else: no read-back, no edit, no delete.
create table public.account_requests (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 100),
  email text not null check (char_length(email) between 3 and 254 and email like '%_@_%'),
  created_at timestamptz not null default now()
);

-- One row per address, however the visitor types its case, so a repeat submit cannot fill the table.
create unique index account_requests_email_key on public.account_requests (lower(email));

alter table public.account_requests enable row level security;

create policy "Anyone can request an account" on public.account_requests
  for insert to anon, authenticated
  with check (true);

revoke all on public.account_requests from anon, authenticated;
grant insert on public.account_requests to anon, authenticated;
