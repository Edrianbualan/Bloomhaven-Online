-- Additive account saves. The Phase 1 foundation tables and their rows are preserved.
create table public.player_saves (
  player_id uuid primary key references auth.users(id) on delete cascade,
  revision bigint not null default 0,
  farm jsonb not null,
  position jsonb not null default '{"x":421,"y":444,"map":"village"}',
  imported_at timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.player_saves enable row level security;
revoke all on public.player_saves from anon, authenticated;
grant select on public.player_saves to authenticated;
create policy read_own_save on public.player_saves for select to authenticated
  using ((select auth.uid()) = player_id);

create or replace function public.bloomhaven_save(
  operation text, expected_revision bigint default null, args jsonb default '{}'::jsonb
) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  s public.player_saves;
  profile public.player_profiles;
  f jsonb;
  p jsonb;
  tile integer;
  item integer;
  equipped integer;
  counter integer;
  wallet integer;
  count_item integer;
  stamp bigint := floor(extract(epoch from clock_timestamp()) * 1000);
  durations integer[] := array[18,28,23,35,26,31,44,40];
  buy_prices integer[] := array[12,18,15,23,16,22,34,30];
  sell_prices integer[] := array[28,41,35,52,38,50,74,67];
  names text[] := array['Carrot','Tomato','Potato','Corn','Rice','Strawberry','Pineapple','Watermelon'];
  msg text := '';
  label text;
  px numeric;
  py numeric;
begin
  if uid is null then raise exception 'Sign in to continue' using errcode = '28000'; end if;
  if operation = 'profile' then
    label := trim(coalesce(args->>'username',''));
    if char_length(label) not between 2 and 24 then raise exception 'Choose a username between 2 and 24 characters'; end if;
    if coalesce(args->>'appearance','0') not in ('0','1','2','3') then raise exception 'Invalid outfit'; end if;
    insert into public.player_profiles(player_id,username,appearance)
      values(uid,label,jsonb_build_object('outfit',coalesce(args->>'appearance','0')::int))
      on conflict(player_id) do update set username=excluded.username, appearance=excluded.appearance;
  end if;
  if operation = 'load' then
    insert into public.player_profiles(player_id,username)
      values(uid,'Farmer') on conflict(player_id) do nothing;
  end if;
  select * into profile from public.player_profiles where player_id=uid;
  if not found then raise exception 'Load the farm first'; end if;
  insert into public.player_saves(player_id,farm)
    values(uid, jsonb_build_object(
      'coins',500,'seeds','[8,4,0,0,0,0,0,0]'::jsonb,'produce','[0,0,0,0,0,0,0,0]'::jsonb,
      'steps',0,'actions','[0,0,0,0,0,0,0]'::jsonb,
      'plots',(select jsonb_agg(case when i<4 then jsonb_build_object('soil',true,'crop',i%2,'watered',1)
                          when i<6 then jsonb_build_object('soil',true,'crop',i%2)
                          else jsonb_build_object('soil',i<32) end order by i) from generate_series(0,47) i)
    ))
    on conflict(player_id) do nothing;
  select * into s from public.player_saves where player_id=uid for update;
  stamp := floor(extract(epoch from clock_timestamp()) * 1000);
  f := s.farm;
  if operation in ('load','profile') then null;
  elsif operation = 'position' then
    px := (args->>'x')::numeric; py := (args->>'y')::numeric;
    if px is null or py is null or px not between 7 and 889 or py not between 8 and 634 then
      raise exception 'Invalid checkpoint';
    end if;
    update public.player_saves set position=jsonb_build_object('x',round(px,1),'y',round(py,1),'map','village'),
      updated_at=clock_timestamp() where player_id=uid returning * into s;
  elsif expected_revision is distinct from s.revision then
    msg := 'Progress changed in another session. Synced the latest save.';
  elsif operation = 'import_layout' then
    if s.revision<>0 or s.imported_at is not null then
      msg := 'Layout import is available only on a fresh cloud farm.';
    elsif jsonb_typeof(args->'soil') is distinct from 'array' then raise exception 'Invalid layout';
    elsif jsonb_array_length(args->'soil')<>48 then raise exception 'Invalid layout';
    else
      for tile in 6..47 loop
        if args->'soil'->tile='true'::jsonb then
          f:=jsonb_set(f,array['plots',tile::text,'soil'],'true'::jsonb);
        end if;
      end loop;
      update public.player_saves set imported_at=clock_timestamp() where player_id=uid returning * into s;
      counter := 6; msg := 'Prepared soil imported.';
    end if;
  elsif operation = 'work' then
    tile := (args->>'tile')::int;
    equipped := (args->>'tool')::int;
    if tile is null or tile not between 0 and 47 or equipped is null or equipped not between 0 and 3 then
      raise exception 'Invalid farming action';
    end if;
    p := f->'plots'->tile;
    if equipped=0 and p->'soil'='false'::jsonb then
      p:=jsonb_build_object('soil',true); counter:=0; msg:='Soil prepared.';
    elsif equipped=1 then
      item:=(args->>'seed')::int;
      if item is null or item not between 0 and 7 then raise exception 'Invalid seed'; end if;
      count_item:=(f->'seeds'->>item)::int;
      if p->'soil'='true'::jsonb and not (p ? 'crop') and count_item>0 then
        p:=p||jsonb_build_object('crop',item);
        f:=jsonb_set(f,array['seeds',item::text],to_jsonb(count_item-1));
        counter:=1; msg:=names[item+1]||' planted.';
      else msg:=case when count_item=0 then 'Buy more seeds from Lina.' else 'Plant on prepared, empty soil.' end; end if;
    elsif equipped=2 and p ? 'crop' and not (p ? 'watered') then
      p:=p||jsonb_build_object('watered',stamp); counter:=2; msg:='Watered. This crop can now grow.';
    elsif equipped=3 and p ? 'watered' then
      item:=(p->>'crop')::int;
      if stamp-(p->>'watered')::bigint>=durations[item+1]*1000 then
        count_item:=(f->'produce'->>item)::int;
        f:=jsonb_set(f,array['produce',item::text],to_jsonb(count_item+1));
        p:=jsonb_build_object('soil',true); counter:=3; msg:=names[item+1]||' harvested!';
      else msg:='Only mature crops can be picked.'; end if;
    else
      msg:=case equipped when 0 then 'This tile is already tilled.' when 2 then 'Plant a seed first, or wait for watered crops to grow.' else 'Only mature crops can be picked.' end;
    end if;
    if counter is not null then f:=jsonb_set(f,array['plots',tile::text],p); end if;
  elsif operation in ('buy','sell') then
    item:=(args->>'item')::int;
    if item is null or item not between 0 and 7 then raise exception 'Invalid item'; end if;
    wallet:=(f->>'coins')::int;
    if operation='buy' and wallet>=buy_prices[item+1] then
      f:=jsonb_set(f,array['seeds',item::text],to_jsonb((f->'seeds'->>item)::int+1));
      f:=jsonb_set(f,array['coins'],to_jsonb(wallet-buy_prices[item+1]));
      counter:=4; msg:=names[item+1]||' seeds purchased.';
    elsif operation='sell' and (f->'produce'->>item)::int>0 then
      f:=jsonb_set(f,array['produce',item::text],to_jsonb((f->'produce'->>item)::int-1));
      f:=jsonb_set(f,array['coins'],to_jsonb(wallet+sell_prices[item+1]));
      counter:=5; msg:=names[item+1]||' sold.';
    else msg:=case when operation='buy' then 'You need more coins.' else 'You have none to sell.' end; end if;
  elsif operation = 'walk' then
    if f->>'steps'='0' then f:=jsonb_set(f,array['steps'],'1'::jsonb); counter:=6; end if;
  else raise exception 'Unknown game action';
  end if;
  if counter is not null then
    if counter<6 then
      f:=jsonb_set(f,array['actions',counter::text],to_jsonb((f->'actions'->>counter)::int+1));
    end if;
    update public.player_saves set farm=f, revision=revision+1, updated_at=clock_timestamp()
      where player_id=uid returning * into s;
  end if;
  return jsonb_build_object('farm',s.farm,'position',s.position,'revision',s.revision,
    'serverTime',stamp,'message',msg,'username',profile.username,'appearance',profile.appearance);
end
$$;
revoke all on function public.bloomhaven_save(text,bigint,jsonb) from public, anon, authenticated;
grant execute on function public.bloomhaven_save(text,bigint,jsonb) to authenticated;
