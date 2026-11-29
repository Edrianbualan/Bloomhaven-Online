create table public.kingdom_development(
 kingdom_id uuid primary key references public.kingdoms(id) on delete cascade,
 level integer not null default 0 check(level between 0 and 5),
 updated_at timestamptz not null default clock_timestamp()
);
alter table public.kingdom_development enable row level security;
revoke all on public.kingdom_development from public,anon,authenticated;

create function public.bloomhaven_development(operation text,args jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare
 uid uuid:=auth.uid(); realm uuid; d public.kingdom_development; s public.player_saves; j public.player_journeys; role_name text;
 cost int; ore_cost int; wood_cost int; coins int; body jsonb;
begin
 if uid is null then raise exception 'Sign in and join a kingdom to view community plans';end if;
 select kingdom_id into realm from public.kingdom_memberships where player_id=uid;
 if realm is null then raise exception 'Join a kingdom to see its shared building plans';end if;
 insert into public.kingdom_development(kingdom_id) values(realm) on conflict do nothing;
 select * into d from public.kingdom_development where kingdom_id=realm for update;
 if operation='build' then
  if d.level>=5 then raise exception 'Your kingdom has completed all five building tiers';end if;
  cost:=150+d.level*150;ore_cost:=d.level+1;wood_cost:=d.level+1;
  select * into s from public.player_saves where player_id=uid for update;
  select * into j from public.player_journeys where player_id=uid for update;
  if not found then raise exception 'Load your journey before contributing';end if;
  coins:=(s.farm->>'coins')::int;body:=j.data;
  if coins<cost or coalesce((body->>'ore')::int,0)<ore_cost or coalesce((body->>'lumber')::int,0)<wood_cost then raise exception 'Gather the listed coins, ore and timber first';end if;
  update public.player_saves set farm=jsonb_set(farm,'{coins}',to_jsonb(coins-cost)),revision=revision+1,updated_at=clock_timestamp() where player_id=uid;
  body:=jsonb_set(jsonb_set(body,'{ore}',to_jsonb((body->>'ore')::int-ore_cost)),'{lumber}',to_jsonb((body->>'lumber')::int-wood_cost));
  select chosen into role_name from public.player_professions where player_id=uid;
  if role_name='Village Leader' then body:=jsonb_set(body,'{roleXP}',coalesce(body->'roleXP','{}'::jsonb)||jsonb_build_object('Village Leader',coalesce((body#>>'{roleXP,Village Leader}')::int,0)+15));end if;
  update public.player_journeys set data=body where player_id=uid;
  update public.kingdom_development set level=level+1,updated_at=clock_timestamp() where kingdom_id=realm returning * into d;
 elsif operation<>'read' then raise exception 'Unknown community building action';
 end if;
 return jsonb_build_object('level',d.level,'nextCoins',150+d.level*150,'nextOre',d.level+1,'nextLumber',d.level+1,'message',case when operation='build' then 'The kingdom completed a community building stage.' else '' end);
end
$$;
revoke all on function public.bloomhaven_development(text,jsonb) from public,anon,authenticated;
grant execute on function public.bloomhaven_development(text,jsonb) to authenticated;

alter table public.kingdom_reports add column status text not null default 'open' check(status in ('open','actioned','dismissed'));
alter table public.kingdom_reports add column moderator_note text;
alter table public.kingdom_reports add column reviewed_by uuid references auth.users(id) on delete set null;
alter table public.kingdom_reports add column reviewed_at timestamptz;
create table public.kingdom_moderators(player_id uuid primary key references auth.users(id) on delete cascade);
alter table public.kingdom_moderators enable row level security;
revoke all on public.kingdom_moderators from public,anon,authenticated;

create function public.bloomhaven_moderation(operation text,args jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare uid uuid:=auth.uid(); report_id bigint; next_status text; note text; report_list jsonb;
begin
 if uid is null or not exists(select 1 from public.kingdom_moderators where player_id=uid) then raise exception 'Moderator access required';end if;
 if operation='resolve' then
  report_id:=(args->>'id')::bigint;next_status:=args->>'status';note:=trim(coalesce(args->>'note',''));
  if next_status not in ('actioned','dismissed') or char_length(note)>300 then raise exception 'Choose a report outcome and a note under 300 characters';end if;
  update public.kingdom_reports set status=next_status,moderator_note=note,reviewed_by=uid,reviewed_at=clock_timestamp() where id=report_id;
  if not found then raise exception 'Report not found';end if;
 elsif operation<>'list' then raise exception 'Unknown moderation action';
 end if;
 select coalesce(jsonb_agg(jsonb_build_object('id',r.id,'player',coalesce(p.username,'Farmer'),'category',r.category,'createdAt',r.created_at,'status',r.status,'note',r.moderator_note) order by r.created_at desc),'[]'::jsonb)
 into report_list from (select * from public.kingdom_reports order by created_at desc limit 50) r
 left join public.player_profiles p on p.player_id=r.subject;
 return jsonb_build_object('reports',report_list);
end
$$;
revoke all on function public.bloomhaven_moderation(text,jsonb) from public,anon,authenticated;
grant execute on function public.bloomhaven_moderation(text,jsonb) to authenticated;
