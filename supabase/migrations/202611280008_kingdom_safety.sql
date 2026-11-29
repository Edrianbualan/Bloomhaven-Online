create table public.kingdom_blocks(
 blocker uuid references auth.users(id) on delete cascade,
 blocked uuid references auth.users(id) on delete cascade,
 primary key(blocker,blocked), check(blocker<>blocked)
);
create table public.kingdom_reports(
 id bigint generated always as identity primary key,
 reporter uuid references auth.users(id) on delete cascade,
 subject uuid references auth.users(id) on delete cascade,
 kingdom_id uuid references public.kingdoms(id) on delete set null,
 category text not null check(category in ('harassment','inappropriate-name','disruptive-behavior')),
 created_at timestamptz not null default clock_timestamp()
);
create index kingdom_reports_reporter_date on public.kingdom_reports(reporter,created_at);
create table public.kingdom_greetings(
 sender uuid primary key references auth.users(id) on delete cascade,
 recipient uuid not null references auth.users(id) on delete cascade,
 kingdom_id uuid not null references public.kingdoms(id) on delete cascade,
 preset text not null check(preset in ('hello','good-harvest','thanks')),
 sent_at timestamptz not null default clock_timestamp(),
 check(sender<>recipient)
);
alter table public.kingdom_blocks enable row level security;
alter table public.kingdom_reports enable row level security;
alter table public.kingdom_greetings enable row level security;
revoke all on public.kingdom_blocks,public.kingdom_reports,public.kingdom_greetings from public,anon,authenticated;

create function public.bloomhaven_social(operation text,args jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare
 uid uuid:=auth.uid(); target uuid; realm uuid;
 label text:=args->>'preset'; marked text:=args->>'category';
 hidden jsonb; roster jsonb; inbox jsonb;
begin
 if uid is null then raise exception 'Sign in to manage kingdom interactions';end if;
 select kingdom_id into realm from public.kingdom_memberships where player_id=uid;
 if operation in ('block','unblock','report','greet') then
  target:=(args->>'player')::uuid;
  if target is null or target=uid then raise exception 'Choose another player';end if;
  if operation<>'unblock' and (realm is null or not exists(
   select 1 from public.kingdom_memberships where kingdom_id=realm and player_id=target)) then
   raise exception 'That player is not in your kingdom';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(uid::text,48));
 end if;
 if operation='block' then
  insert into public.kingdom_blocks values(uid,target) on conflict do nothing;
 elsif operation='unblock' then
  delete from public.kingdom_blocks where blocker=uid and blocked=target;
 elsif operation='report' then
  if marked is null or marked not in ('harassment','inappropriate-name','disruptive-behavior') then raise exception 'Choose a report category';end if;
  if (select count(*) from public.kingdom_reports where reporter=uid and created_at>clock_timestamp()-interval '1 hour')>=5 then
   raise exception 'Report limit reached. Try again later';
  end if;
  insert into public.kingdom_reports(reporter,subject,kingdom_id,category) values(uid,target,realm,marked);
 elsif operation='greet' then
  if label is null or label not in ('hello','good-harvest','thanks') then raise exception 'Choose a preset greeting';end if;
  if exists(select 1 from public.kingdom_blocks where (blocker=uid and blocked=target) or (blocker=target and blocked=uid)) then raise exception 'Greetings are unavailable for that member';end if;
  if exists(select 1 from public.kingdom_greetings where sender=uid and sent_at>clock_timestamp()-interval '10 seconds') then raise exception 'Wait a few seconds before sending another greeting';end if;
  insert into public.kingdom_greetings(sender,recipient,kingdom_id,preset) values(uid,target,realm,label)
   on conflict(sender) do update set recipient=excluded.recipient,kingdom_id=excluded.kingdom_id,preset=excluded.preset,sent_at=excluded.sent_at;
 elsif operation<>'list' then raise exception 'Unknown interaction';
 end if;
 select coalesce(jsonb_agg(player),'[]'::jsonb) into hidden from (
  select case when blocker=uid then blocked else blocker end player
  from public.kingdom_blocks where blocker=uid or blocked=uid group by 1
 ) hidden_members;
 select coalesce(jsonb_agg(jsonb_build_object('id',m.player_id,'name',coalesce(p.username,'Farmer'),'blocked',
  exists(select 1 from public.kingdom_blocks where blocker=uid and blocked=m.player_id)) order by coalesce(p.username,'Farmer')),'[]'::jsonb)
 into roster from (
  select player_id from public.kingdom_memberships where kingdom_id=realm
  union select blocked from public.kingdom_blocks where blocker=uid
 ) m left join public.player_profiles p on p.player_id=m.player_id
 where m.player_id<>uid
 and not exists(select 1 from public.kingdom_blocks where blocker=m.player_id and blocked=uid
  and not exists(select 1 from public.kingdom_blocks where blocker=uid and blocked=m.player_id));
 select coalesce(jsonb_agg(jsonb_build_object('name',coalesce(p.username,'Farmer'),'preset',g.preset,'sentAt',g.sent_at) order by g.sent_at desc),'[]'::jsonb)
 into inbox from public.kingdom_greetings g left join public.player_profiles p on p.player_id=g.sender
 join public.kingdom_memberships m on m.player_id=g.sender and m.kingdom_id=g.kingdom_id
 where g.recipient=uid and g.kingdom_id=realm and g.sent_at>clock_timestamp()-interval '90 seconds'
 and not exists(select 1 from public.kingdom_blocks where (blocker=uid and blocked=g.sender) or (blocker=g.sender and blocked=uid));
 return jsonb_build_object('hidden',hidden,'roster',roster,'inbox',inbox);
end
$$;
revoke all on function public.bloomhaven_social(text,jsonb) from public,anon,authenticated;
grant execute on function public.bloomhaven_social(text,jsonb) to authenticated;
