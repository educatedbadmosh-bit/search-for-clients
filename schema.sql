-- Search for Clients — Supabase schema
-- Run this entire file in Supabase Dashboard > SQL Editor.
-- IMPORTANT: This uses signed auth.jwt() email claims for the single admin.
-- Never put a service_role/secret key in the frontend.

create extension if not exists pgcrypto;

create table if not exists public.client_leads (
  id uuid primary key default gen_random_uuid(),
  client_name text not null,
  source text not null,
  requirements text not null,
  audience text not null check (audience in ('free','paid')),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now()
);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  status text not null default 'inactive' check (status in ('active','inactive','expired')),
  plan text not null default 'Starter',
  starts_at timestamptz,
  ends_at timestamptz,
  payment_request_id uuid,
  updated_at timestamptz not null default now()
);

create table if not exists public.payment_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan text not null,
  amount integer not null check (amount > 0),
  upi_reference text not null,
  proof_path text not null,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.scam_reports (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.client_leads(id) on delete cascade,
  reporter_id uuid not null references auth.users(id) on delete cascade,
  description text not null,
  evidence_paths text[] not null check (cardinality(evidence_paths) >= 2),
  status text not null default 'pending' check (status in ('pending','accepted','rejected')),
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.client_leads enable row level security;
alter table public.subscriptions enable row level security;
alter table public.payment_requests enable row level security;
alter table public.scam_reports enable row level security;

-- Helper expression: the administrator is identified by the signed-in email claim.
-- The UI hides the tab too, but these policies are the actual security boundary.
drop policy if exists "leads visible by audience" on public.client_leads;
create policy "leads visible by audience" on public.client_leads
for select to authenticated
using (
  lower(coalesce(auth.jwt()->>'email','')) = 'educatedbadmosh@gmail.com'
  or audience = 'free'
  or (
    audience = 'paid'
    and exists (
      select 1 from public.subscriptions s
      where s.user_id = (select auth.uid())
        and s.status = 'active'
        and s.ends_at > now()
    )
  )
);

drop policy if exists "admin inserts leads" on public.client_leads;
create policy "admin inserts leads" on public.client_leads
for insert to authenticated
with check (
  lower(coalesce(auth.jwt()->>'email','')) = 'educatedbadmosh@gmail.com'
  and created_by = (select auth.uid())
);
drop policy if exists "admin deletes leads" on public.client_leads;
create policy "admin deletes leads" on public.client_leads
for delete to authenticated
using (lower(coalesce(auth.jwt()->>'email','')) = 'educatedbadmosh@gmail.com');

drop policy if exists "users read own subscription or admin" on public.subscriptions;
create policy "users read own subscription or admin" on public.subscriptions
for select to authenticated
using (user_id = (select auth.uid()) or lower(coalesce(auth.jwt()->>'email','')) = 'educatedbadmosh@gmail.com');
drop policy if exists "admin manages subscriptions" on public.subscriptions;
create policy "admin manages subscriptions" on public.subscriptions
for all to authenticated
using (lower(coalesce(auth.jwt()->>'email','')) = 'educatedbadmosh@gmail.com')
with check (lower(coalesce(auth.jwt()->>'email','')) = 'educatedbadmosh@gmail.com');

drop policy if exists "users create own payment requests" on public.payment_requests;
create policy "users create own payment requests" on public.payment_requests
for insert to authenticated
with check (user_id = (select auth.uid()) and status = 'pending');
drop policy if exists "users read own payments or admin" on public.payment_requests;
create policy "users read own payments or admin" on public.payment_requests
for select to authenticated
using (user_id = (select auth.uid()) or lower(coalesce(auth.jwt()->>'email','')) = 'educatedbadmosh@gmail.com');
drop policy if exists "admin reviews payments" on public.payment_requests;
create policy "admin reviews payments" on public.payment_requests
for update to authenticated
using (lower(coalesce(auth.jwt()->>'email','')) = 'educatedbadmosh@gmail.com')
with check (lower(coalesce(auth.jwt()->>'email','')) = 'educatedbadmosh@gmail.com');

drop policy if exists "users submit own scam reports" on public.scam_reports;
create policy "users submit own scam reports" on public.scam_reports
for insert to authenticated
with check (reporter_id = (select auth.uid()) and status = 'pending');
drop policy if exists "users read own reports or admin" on public.scam_reports;
create policy "users read own reports or admin" on public.scam_reports
for select to authenticated
using (reporter_id = (select auth.uid()) or lower(coalesce(auth.jwt()->>'email','')) = 'educatedbadmosh@gmail.com');
drop policy if exists "admin reviews scam reports" on public.scam_reports;
create policy "admin reviews scam reports" on public.scam_reports
for update to authenticated
using (lower(coalesce(auth.jwt()->>'email','')) = 'educatedbadmosh@gmail.com')
with check (lower(coalesce(auth.jwt()->>'email','')) = 'educatedbadmosh@gmail.com');

-- Private evidence buckets. Do not make these buckets public.
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values
 ('scam-evidence','scam-evidence',false,10485760,array['image/jpeg','image/png','image/webp']),
 ('payment-proofs','payment-proofs',false,10485760,array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

drop policy if exists "users upload own scam evidence" on storage.objects;
create policy "users upload own scam evidence" on storage.objects
for insert to authenticated
with check (bucket_id = 'scam-evidence' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "admin reads scam evidence" on storage.objects;
create policy "admin reads scam evidence" on storage.objects
for select to authenticated
using (bucket_id = 'scam-evidence' and lower(coalesce(auth.jwt()->>'email','')) = 'educatedbadmosh@gmail.com');

drop policy if exists "users upload own payment proof" on storage.objects;
create policy "users upload own payment proof" on storage.objects
for insert to authenticated
with check (bucket_id = 'payment-proofs' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "admin reads payment proofs" on storage.objects;
create policy "admin reads payment proofs" on storage.objects
for select to authenticated
using (bucket_id = 'payment-proofs' and lower(coalesce(auth.jwt()->>'email','')) = 'educatedbadmosh@gmail.com');

grant select, insert, delete on public.client_leads to authenticated;
grant select, insert, update on public.subscriptions to authenticated;
grant select, insert, update on public.payment_requests to authenticated;
grant select, insert, update on public.scam_reports to authenticated;
