create table public.kingdoms (
 id uuid primary key default gen_random_uuid(),
 topic_nonce uuid not null default gen_random_uuid(),
 owner_id uuid references auth.users(id) on delete set null,
 name text not null check(char_length(name) between 3 and 32),
 description text not null default '' check(char_length(description)<=120),
 is_public boolean not null default false,
 code text unique,
 capacity integer not null default 8 check(capacity between 2 and 8),
 opened_at timestamptz not null default now()
);
create table public.kingdom_memberships (
 player_id uuid primary key references auth.users(id) on delete cascade,
 kingdom_id uuid not null references public.kingdoms(id) on delete cascade,
 unique(kingdom_id,player_id)
);
create table public.kingdom_connections (
 kingdom_id uuid not null, player_id uuid not null, session_id uuid not null,
 seen_at timestamptz not null default clock_timestamp(),
 primary key(kingdom_id,player_id,session_id),
 foreign key(kingdom_id,player_id) references public.kingdom_memberships(kingdom_id,player_id) on delete cascade
);
create table public.kingdom_garden_contributions (
 kingdom_id uuid not null references public.kingdoms(id) on delete cascade,
 player_id uuid not null references auth.users(id) on delete cascade,
 primary key(kingdom_id,player_id)
);
create index kingdom_connections_recent on public.kingdom_connections(kingdom_id,seen_at);
alter table public.kingdoms enable row level security;
alter table public.kingdom_memberships enable row level security;
alter table public.kingdom_connections enable row level security;
alter table public.kingdom_garden_contributions enable row level security;
revoke all on public.kingdoms,public.kingdom_memberships,public.kingdom_connections,public.kingdom_garden_contributions from public,anon,authenticated;

insert into public.kingdoms(name,description,is_public)
values ('Tala Commons','Meet other farmers and plant the royal garden together.',true);

create function public.bloomhaven_room_access(topic text)
returns boolean language sql stable security definer set search_path=''
as $$
 select exists(select 1 from public.kingdom_memberships m join public.kingdoms k on k.id=m.kingdom_id
 where m.player_id=(select auth.uid()) and topic=('kingdom:'||k.topic_nonce::text));
$$;
revoke all on function public.bloomhaven_room_access(text) from public,anon,authenticated;
grant execute on function public.bloomhaven_room_access(text) to authenticated;

create policy bloomhaven_realtime_receive on realtime.messages
for select to authenticated using (
 realtime.messages.extension in ('broadcast','presence')
 and (select public.bloomhaven_room_access(realtime.topic()))
);
create policy bloomhaven_realtime_send on realtime.messages
for insert to authenticated with check (
 realtime.messages.extension in ('broadcast','presence')
 and (select public.bloomhaven_room_access(realtime.topic()))
);

create function public.bloomhaven_kingdom(operation text, args jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare
 uid uuid:=auth.uid();
 current_room uuid;
 target_room uuid;
 session_key uuid;
 room public.kingdoms;
 label text;
 room_list jsonb;
 current_data jsonb;
 member_total int;
 garden_total int;
begin
 if uid is null then raise exception 'Sign in to open kingdoms' using errcode='28000';end if;
 -- Serialize short membership changes to keep capacity and topic rotation atomic.
 if operation in ('create','join','leave') then
  perform pg_advisory_xact_lock(663281);
 end if;
 select kingdom_id into current_room from public.kingdom_memberships where player_id=uid;
 if operation='create' then
  label:=trim(coalesce(args->>'name',''));
  if char_length(label) not between 3 and 32 or char_length(coalesce(args->>'description',''))>120 then
   raise exception 'Use a 3–32 character name and a description of up to 120 characters';
  end if;
  if exists(select 1 from public.kingdoms where owner_id=uid) then
   -- Return to the existing private kingdom through the browser's My kingdom entry.
   raise exception 'You already own a private kingdom';
  end if;
  insert into public.kingdoms(owner_id,name,description,code)
   values(uid,label,trim(coalesce(args->>'description','')),replace(gen_random_uuid()::text,'-',''))
   returning id into target_room;
 elsif operation='join' then
  if coalesce(args->>'code','')<>'' then
   select * into room from public.kingdoms where code=lower(trim(args->>'code')) for update;
  else
   select * into room from public.kingdoms where id=(args->>'id')::uuid and (is_public or owner_id=uid or id=current_room) for update;
  end if;
  if room.id is null then raise exception 'Kingdom or invitation code not found';end if;
  target_room:=room.id;
  select count(*) into member_total from public.kingdom_memberships where kingdom_id=target_room;
  if target_room is distinct from current_room and member_total>=room.capacity then
   raise exception 'This kingdom has reached its membership limit';
  end if;
 elsif operation='leave' then
  update public.kingdoms set topic_nonce=gen_random_uuid() where id=current_room;
  delete from public.kingdom_memberships where player_id=uid;
  current_room:=null;
 elsif operation in ('heartbeat','disconnect') then
  session_key:=(args->>'session')::uuid;
  target_room:=(args->>'id')::uuid;
  if session_key is null or current_room is distinct from target_room then raise exception 'Kingdom membership changed';end if;
  if operation='heartbeat' then
   delete from public.kingdom_connections where kingdom_id=current_room and seen_at<clock_timestamp()-interval '45 seconds';
   insert into public.kingdom_connections(kingdom_id,player_id,session_id) values(current_room,uid,session_key)
    on conflict(kingdom_id,player_id,session_id) do update set seen_at=clock_timestamp();
  else
   delete from public.kingdom_connections where kingdom_id=current_room and player_id=uid and session_id=session_key;
  end if;
  target_room:=null;
 elsif operation='garden' then
  if current_room is null then raise exception 'Join a kingdom to help its garden';end if;
  perform 1 from public.kingdoms where id=current_room for update;
  if (select count(*) from public.kingdom_garden_contributions where kingdom_id=current_room)<8 then
   insert into public.kingdom_garden_contributions(kingdom_id,player_id) values(current_room,uid) on conflict do nothing;
  end if;
 elsif operation<>'list' then
  raise exception 'Unknown kingdom action';
 end if;
 if target_room is not null and target_room is distinct from current_room then
  update public.kingdoms set topic_nonce=gen_random_uuid() where id=current_room;
  delete from public.kingdom_memberships where player_id=uid;
  insert into public.kingdom_memberships(player_id,kingdom_id) values(uid,target_room);
  current_room:=target_room;
 end if;
 select coalesce(jsonb_agg(data order by name,id),'[]'::jsonb) into room_list from (
  select k.name,k.id,jsonb_build_object(
   'id',k.id,'name',k.name,'description',k.description,'capacity',k.capacity,'public',k.is_public,
   'owned',coalesce(k.owner_id=uid,false),'members',(select count(*) from public.kingdom_memberships where kingdom_id=k.id),
   'online',(select count(distinct player_id) from public.kingdom_connections where kingdom_id=k.id and seen_at>=clock_timestamp()-interval '45 seconds'),
   'code',case when k.owner_id=uid then k.code end
  ) data from public.kingdoms k where k.is_public or k.owner_id=uid or k.id=current_room
 ) visible;
 if current_room is not null then
  select count(*) into garden_total from public.kingdom_garden_contributions where kingdom_id=current_room;
  select value into current_data from jsonb_array_elements(room_list) where value->>'id'=current_room::text;
  current_data:=current_data||jsonb_build_object('topic',(select topic_nonce from public.kingdoms where id=current_room),'garden',garden_total,'contributed',
    exists(select 1 from public.kingdom_garden_contributions where kingdom_id=current_room and player_id=uid));
 end if;
 return jsonb_build_object('rooms',room_list,'active',current_data,'player',uid);
end
$$;

revoke all on function public.bloomhaven_kingdom(text,jsonb) from public,anon,authenticated;
grant execute on function public.bloomhaven_kingdom(text,jsonb) to authenticated;
