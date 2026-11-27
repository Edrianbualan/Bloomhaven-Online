-- Phase 2 foundation. Apply to a development Supabase project before integration.
-- Canonical coins and inventory writes are reserved for future transactional RPCs.
create table public.player_profiles (
  player_id uuid primary key references auth.users(id) on delete cascade,
  username text not null check (char_length(username) between 2 and 24),
  appearance jsonb not null default '{}'::jsonb
);
create table public.farms (
  player_id uuid primary key references public.player_profiles(player_id) on delete cascade,
  coins integer not null default 500 check (coins >= 0),
  updated_at timestamptz not null default now()
);
create table public.farm_tiles (
  player_id uuid references public.farms(player_id) on delete cascade,
  tile int check (tile between 0 and 47),
  tilled boolean not null default false,
  crop_id int check (crop_id between 0 and 7),
  watered_at timestamptz,
  primary key (player_id, tile),
  check (crop_id is null or tilled),
  check (watered_at is null or crop_id is not null)
);
create table public.inventory (
  player_id uuid references public.farms(player_id) on delete cascade,
  item_key text,
  quantity integer not null check (quantity >= 0),
  primary key (player_id, item_key)
);
alter table public.player_profiles enable row level security;
alter table public.farms enable row level security;
alter table public.farm_tiles enable row level security;
alter table public.inventory enable row level security;
revoke all on public.player_profiles, public.farms, public.farm_tiles, public.inventory from anon, authenticated;
grant select on public.player_profiles, public.farms, public.farm_tiles, public.inventory to authenticated;
create policy read_own_profile on public.player_profiles for select to authenticated using ((select auth.uid()) = player_id);
create policy read_own_farm on public.farms for select to authenticated using ((select auth.uid()) = player_id);
create policy read_own_tiles on public.farm_tiles for select to authenticated using ((select auth.uid()) = player_id);
create policy read_own_inventory on public.inventory for select to authenticated using ((select auth.uid()) = player_id);
