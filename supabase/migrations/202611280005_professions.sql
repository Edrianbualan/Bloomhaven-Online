create table public.player_professions(
 player_id uuid primary key references auth.users(id) on delete cascade,
 chosen text not null check(chosen in ('Farmer','Merchant','Builder','Explorer')),
 keep_visited boolean not null default false
);
alter table public.player_professions enable row level security;
revoke all on public.player_professions from public,anon,authenticated;

create function public.bloomhaven_profession(operation text, choice text default null)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare
 uid uuid:=auth.uid();
 p public.player_professions;
 s public.player_saves;
 xp jsonb;
begin
 if uid is null then raise exception 'Sign in to choose a profession';end if;
 select * into s from public.player_saves where player_id=uid;
 if not found then raise exception 'Load the farm first';end if;
 if operation='choose' then
  if choice is null or choice not in ('Farmer','Merchant','Builder','Explorer') then raise exception 'Unknown profession';end if;
  insert into public.player_professions(player_id,chosen) values(uid,choice)
   on conflict(player_id) do update set chosen=excluded.chosen;
 elsif operation='keep' then
  if s.position->>'map' is distinct from 'village' or
   abs((s.position->>'x')::numeric-241)>3 or abs((s.position->>'y')::numeric-420)>3
   then raise exception 'Reach Tala Keep first';end if;
  insert into public.player_professions(player_id,chosen,keep_visited) values(uid,'Farmer',true)
   on conflict(player_id) do update set keep_visited=true;
 elsif operation<>'read' then raise exception 'Unknown profession action';
 end if;
 select * into p from public.player_professions where player_id=uid;
 xp:=jsonb_build_object(
  'Farmer',5*((s.farm->'actions'->>1)::bigint+(s.farm->'actions'->>2)::bigint+(s.farm->'actions'->>3)::bigint),
  'Merchant',8*((s.farm->'actions'->>4)::bigint+(s.farm->'actions'->>5)::bigint),
  'Builder',30*(select count(*) from public.kingdom_garden_contributions where player_id=uid),
  'Explorer',case when p.keep_visited then 30 else 0 end
 );
 return jsonb_build_object('chosen',coalesce(p.chosen,'Farmer'),'xp',xp);
end
$$;
revoke all on function public.bloomhaven_profession(text,text) from public,anon,authenticated;
grant execute on function public.bloomhaven_profession(text,text) to authenticated;
