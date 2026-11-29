alter function public.bloomhaven_journey(text,jsonb) rename to bloomhaven_journey_companions;
revoke all on function public.bloomhaven_journey_companions(text,jsonb) from public,anon,authenticated;
create function public.bloomhaven_journey(operation text,args jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare
 uid uuid:=auth.uid(); j public.player_journeys; s public.player_saves; tier int; cost int; coins int;
begin
 if operation is distinct from 'house' then
  return public.bloomhaven_journey_companions(operation,args);
 end if;
 if uid is null then raise exception 'Sign in to save house plans';end if;
 insert into public.player_journeys(player_id) values(uid) on conflict do nothing;
 select * into j from public.player_journeys where player_id=uid for update;
 select * into s from public.player_saves where player_id=uid for update;
 if not found or j.checkpoint is not null or s.position->>'map' is distinct from 'house' then
  raise exception 'Go inside your cottage to use the house plans';
 end if;
 tier:=coalesce((j.data->>'houseLevel')::int,1);
 if tier>=5 then raise exception 'Your house is already fully upgraded';end if;
 cost:=tier*125; coins:=(s.farm->>'coins')::int;
 if coins<cost then raise exception 'You need more coins';end if;
 update public.player_saves set farm=jsonb_set(farm,'{coins}',to_jsonb(coins-cost)),
  revision=revision+1,updated_at=clock_timestamp() where player_id=uid;
 update public.player_journeys set data=jsonb_set(data,'{houseLevel}',to_jsonb(tier+1))
  where player_id=uid returning * into j;
 return j.data||jsonb_build_object('checkpoint',j.checkpoint,'message','Your house has been upgraded.');
end
$$;
revoke all on function public.bloomhaven_journey(text,jsonb) from public,anon,authenticated;
grant execute on function public.bloomhaven_journey(text,jsonb) to authenticated;
