-- Run in Supabase SQL Editor. Profiles are private; bookings are visible only to their owner.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  first_name text,
  last_name text,
  phone text,
  created_at timestamptz not null default now()
);
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  calendar_event_id text not null unique,
  start_at timestamptz not null,
  end_at timestamptz not null,
  service_ids text[] not null,
  service_names text,
  areas text[] not null default '{}',
  total integer not null default 0,
  status text not null default 'confirmed' check (status in ('confirmed','cancelled')),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
alter table public.bookings enable row level security;
drop policy if exists "profile owner select" on public.profiles;
create policy "profile owner select" on public.profiles for select to authenticated using (auth.uid()=id);
drop policy if exists "profile owner insert" on public.profiles;
create policy "profile owner insert" on public.profiles for insert to authenticated with check (auth.uid()=id);
drop policy if exists "profile owner update" on public.profiles;
create policy "profile owner update" on public.profiles for update to authenticated using (auth.uid()=id) with check (auth.uid()=id);
drop policy if exists "booking owner select" on public.bookings;
create policy "booking owner select" on public.bookings for select to authenticated using (auth.uid()=user_id);
-- Booking writes and cancellations are performed only by Netlify Functions using the server-only service role key.

-- Automatically create a private profile row after email or Google registration.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  full_name text;
  first_name text;
  last_name text;
begin
  full_name := coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', '');
  first_name := coalesce(new.raw_user_meta_data->>'first_name', split_part(full_name, ' ', 1), '');
  last_name := coalesce(new.raw_user_meta_data->>'last_name', nullif(trim(substr(full_name, length(first_name)+1)), ''), '');
  insert into public.profiles(id, first_name, last_name, phone)
  values (new.id, first_name, last_name, coalesce(new.raw_user_meta_data->>'phone',''))
  on conflict (id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();
