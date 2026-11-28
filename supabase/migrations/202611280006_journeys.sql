create table public.player_journeys(
 player_id uuid primary key references auth.users(id) on delete cascade,
 data jsonb not null default '{"visited":[],"finds":[],"supplies":0,"dragon":null}',
 checkpoint jsonb,
 last_gather timestamptz
);
alter table public.player_journeys enable row level security;
revoke all on public.player_journeys from public,anon,authenticated;

create function public.bloomhaven_journey(operation text, args jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare
 uid uuid:=auth.uid(); j public.player_journeys; body jsonb; creature jsonb;
 place text:=args->>'region'; species int; label text; message text:='';
 x numeric; y numeric; available int; bond int; tier int; cost int; coins int; farm_save public.player_saves;
 regions constant text[]:=array['whisperwood','ironhold','frostvale','sunridge','coral','moonveil','dragonreach'];
begin
 if uid is null then raise exception 'Sign in to save journeys';end if;
 insert into public.player_journeys(player_id) values(uid) on conflict do nothing;
 select * into j from public.player_journeys where player_id=uid for update;
 body:=j.data; creature:=body->'dragon'; available:=(body->>'supplies')::int;
 if operation='travel' then
  if place is null or place<>all(regions) then raise exception 'Unknown trail';end if;
  if not (body->'visited' ? place) then body:=jsonb_set(body,'{visited}',(body->'visited')||to_jsonb(place));end if;
  j.checkpoint:=jsonb_build_object('map',place,'x',640,'y',979);
 elsif operation='return' then
  j.checkpoint:=null;
 elsif operation='position' then
  x:=(args->>'x')::numeric; y:=(args->>'y')::numeric;
  if place is null or j.checkpoint->>'map' is distinct from place or x is null or y is null or x not between 12 and 1348 or y not between 12 and 1140 then raise exception 'Invalid trail checkpoint';end if;
  j.checkpoint:=jsonb_build_object('map',place,'x',round(x,1),'y',round(y,1));
 elsif operation='gather' then
  if place is null or j.checkpoint->>'map' is distinct from place or abs((j.checkpoint->>'x')::numeric-640)>33 or abs((j.checkpoint->>'y')::numeric-540)>33 then raise exception 'Approach the landmark first';end if;
  if j.last_gather>clock_timestamp()-interval '10 seconds' then message:='More supplies will appear shortly.';
  else
   if not (body->'finds' ? place) then body:=jsonb_set(body,'{finds}',(body->'finds')||to_jsonb(place));end if;
   body:=jsonb_set(body,'{supplies}',to_jsonb(least(24,available+1)));
   j.last_gather:=clock_timestamp(); message:='Discovery recorded. One ration gathered.';
  end if;
 elsif operation='hatch' then
  species:=(args->>'kind')::int; label:=trim(coalesce(args->>'name',''));
  if j.checkpoint->>'map' is distinct from 'dragonreach' or not (body->'finds' ? 'dragonreach') or abs((j.checkpoint->>'x')::numeric-640)>33 or abs((j.checkpoint->>'y')::numeric-540)>33 then raise exception 'Gather a ration at the sanctuary first';end if;
  if creature<>'null'::jsonb then raise exception 'You already have a dragon';end if;
  if species is null or species not between 0 and 6 or char_length(label) not between 2 and 24 then raise exception 'Choose a species and a name of 2–24 characters';end if;
  body:=jsonb_set(body,'{dragon}',jsonb_build_object('kind',species,'name',label,'bond',0));message:=label||' hatched!';
 elsif operation='upgrade' then
  if j.checkpoint is not null then raise exception 'Return to the Ironleaf Smithy';end if;
  select * into farm_save from public.player_saves where player_id=uid for update;
  if not found or farm_save.position->>'map' is distinct from 'village' or
   abs((farm_save.position->>'x')::numeric-203)>33 or abs((farm_save.position->>'y')::numeric-293)>33 then raise exception 'Approach the Ironleaf Smithy'; end if;
  tier:=coalesce((body->>'tier')::int,0);
  if tier>=8 then raise exception 'You already have the highest tier';end if;
  cost:=30+tier*25; coins:=(farm_save.farm->>'coins')::int;
  if coins<cost or available<tier then raise exception 'You need more coins or trail rations';end if;
  update public.player_saves set farm=jsonb_set(farm,'{coins}',to_jsonb(coins-cost)),revision=revision+1,updated_at=clock_timestamp() where player_id=uid;
  body:=jsonb_set(jsonb_set(body,'{tier}',to_jsonb(tier+1)),'{supplies}',to_jsonb(available-tier));message:='The blacksmith equipped your new blade.';
 elsif operation='feed' then
  if creature='null'::jsonb or available<1 then raise exception 'A dragon and a ration are required';end if;
  bond:=(creature->>'bond')::int;
  if bond>=12 then message:='Your companion is fully bonded.';
  else
   body:=jsonb_set(jsonb_set(body,'{supplies}',to_jsonb(available-1)),'{dragon,bond}',to_jsonb(bond+1));message:='Friendship increased.';
  end if;
 elsif operation<>'read' then raise exception 'Unknown journey action';
 end if;
 if operation<>'read' then update public.player_journeys set data=body,checkpoint=j.checkpoint,last_gather=j.last_gather where player_id=uid;end if;
 return body||jsonb_build_object('checkpoint',j.checkpoint,'message',message);
end
$$;
revoke all on function public.bloomhaven_journey(text,jsonb) from public,anon,authenticated;
grant execute on function public.bloomhaven_journey(text,jsonb) to authenticated;
