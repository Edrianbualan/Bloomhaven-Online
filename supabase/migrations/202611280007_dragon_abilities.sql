alter function public.bloomhaven_journey(text,jsonb) rename to bloomhaven_journey_v6;
revoke all on function public.bloomhaven_journey_v6(text,jsonb) from public,anon,authenticated;

create function public.bloomhaven_journey(operation text,args jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare
 uid uuid:=auth.uid(); j public.player_journeys; body jsonb; bond int;
 destination text:=args->>'region'; message text; now_ms bigint;
begin
 if operation not in ('flight','scout') then
  return public.bloomhaven_journey_v6(operation,args);
 end if;
 if uid is null then raise exception 'Sign in to save journeys';end if;
 select * into j from public.player_journeys where player_id=uid for update;
 if not found or j.data->'dragon'='null'::jsonb then raise exception 'Hatch a companion first';end if;
 body:=j.data;
 bond:=coalesce((body->'dragon'->>'bond')::int,0);
 now_ms:=floor(extract(epoch from clock_timestamp())*1000);
 if operation='scout' then
  if bond<4 then raise exception 'Reach 4 friendship to unlock Trail Sense';end if;
  if j.checkpoint is null then raise exception 'Trail Sense works in an outdoor region';end if;
  if coalesce((body->>'scoutedAt')::bigint,0)>now_ms-45000 then raise exception 'Trail Sense is still recovering';end if;
  if (body->>'supplies')::int>=24 then raise exception 'Your ration pouch is full';end if;
  body:=body||jsonb_build_object('scoutedAt',now_ms,'supplies',(body->>'supplies')::int+1);
  message:='Your dragon found a ration.';
 else
  if bond<10 then raise exception 'Reach 10 friendship to unlock flight';end if;
  if j.checkpoint is null and exists(select 1 from public.player_saves where player_id=uid and position->>'map'='house') then raise exception 'Step outside to fly';end if;
  if destination='village' then
   if j.checkpoint is null then raise exception 'You are already in Bloomhaven';end if;
   j.checkpoint:=null;
  elsif destination is not null and body->'visited' ? destination
    and destination=any(array['whisperwood','ironhold','frostvale','sunridge','coral','moonveil','dragonreach']) then
   if destination=j.checkpoint->>'map' then raise exception 'You are already in that region';end if;
   j.checkpoint:=jsonb_build_object('map',destination,'x',640,'y',979);
  else raise exception 'Discover that region on foot before flying there';
  end if;
  message:='Your dragon carried you to the trailhead.';
 end if;
 update public.player_journeys set data=body,checkpoint=j.checkpoint where player_id=uid;
 return body||jsonb_build_object('checkpoint',j.checkpoint,'message',message);
end
$$;
revoke all on function public.bloomhaven_journey(text,jsonb) from public,anon,authenticated;
grant execute on function public.bloomhaven_journey(text,jsonb) to authenticated;
