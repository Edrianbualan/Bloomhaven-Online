alter table public.player_professions drop constraint if exists player_professions_chosen_check;
alter table public.player_professions add constraint player_professions_chosen_check check(chosen in (
 'Farmer','Blacksmith','Miner','Merchant','Builder','Fisherman','Explorer','Knight','Mage','Dragon Keeper','Lumberjack','Village Leader'
));
alter function public.bloomhaven_profession(text,text) rename to bloomhaven_profession_v61;
revoke all on function public.bloomhaven_profession_v61(text,text) from public,anon,authenticated;

create function public.bloomhaven_profession(operation text, choice text default null)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare
 uid uuid:=auth.uid(); p public.player_professions; base jsonb; tracks jsonb; xp jsonb;
 roles constant text[]:=array['Farmer','Blacksmith','Miner','Merchant','Builder','Fisherman','Explorer','Knight','Mage','Dragon Keeper','Lumberjack','Village Leader'];
begin
 if uid is null then raise exception 'Sign in to manage professions';end if;
 if operation='choose' then
  if choice is null or not choice=any(roles) then raise exception 'Choose a listed profession';end if;
  insert into public.player_professions(player_id,chosen) values(uid,choice)
   on conflict(player_id) do update set chosen=excluded.chosen;
 elsif operation='keep' then
  base:=public.bloomhaven_profession_v61('keep',null);
 elsif operation='read' then null;
 else raise exception 'Unknown profession action';
 end if;
 if base is null then base:=public.bloomhaven_profession_v61('read',null);end if;
 select * into p from public.player_professions where player_id=uid;
 select data->'roleXP' into tracks from public.player_journeys where player_id=uid;
 xp:=coalesce(base->'xp','{}'::jsonb)||coalesce(tracks,'{}'::jsonb);
 return jsonb_build_object('chosen',coalesce(p.chosen,'Farmer'),'xp',xp);
end
$$;
revoke all on function public.bloomhaven_profession(text,text) from public,anon,authenticated;
grant execute on function public.bloomhaven_profession(text,text) to authenticated;

alter function public.bloomhaven_journey(text,jsonb) rename to bloomhaven_journey_houseplans;
revoke all on function public.bloomhaven_journey_houseplans(text,jsonb) from public,anon,authenticated;

create function public.bloomhaven_journey(operation text,args jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare
 uid uuid:=auth.uid(); j public.player_journeys; p public.player_professions; chosen_role text;
 body jsonb; result jsonb; place text:=args->>'region'; role_xp jsonb; value int; coins int; amount int; item text; tier int; saved_position jsonb;
 now_ms bigint:=floor(extract(epoch from clock_timestamp())*1000);
 allowed constant text[]:=array['mine','chop','fish','cast','adventure','sanctuary'];
begin
 if operation='furnish' then
  if uid is null then raise exception 'Sign in to save furnishings';end if;
  insert into public.player_journeys(player_id) values(uid) on conflict do nothing;
  select * into j from public.player_journeys where player_id=uid for update;
  select position into saved_position from public.player_saves where player_id=uid;
  if j.checkpoint is not null or saved_position->>'map' is distinct from 'house' then raise exception 'Choose furnishings inside your cottage';end if;
  item:=args->>'item';tier:=coalesce((j.data->>'houseLevel')::int,1);
  if item not in ('settee','hearth','wallmap','starLamp') then raise exception 'Unknown furnishing';end if;
  if tier<(case item when 'settee' then 2 when 'hearth' then 3 when 'wallmap' then 4 else 5 end) then raise exception 'Upgrade your cottage to unlock that furnishing';end if;
  if coalesce(j.data->'furniture','[]'::jsonb) ? item then body:=jsonb_set(j.data,'{furniture}',coalesce(j.data->'furniture','[]'::jsonb)-item);
  else body:=jsonb_set(j.data,'{furniture}',coalesce(j.data->'furniture','[]'::jsonb)||jsonb_build_array(item));end if;
  update public.player_journeys set data=body where player_id=uid;
  return body||jsonb_build_object('checkpoint',j.checkpoint,'message','Cottage furnishing updated.');
 end if;
 if operation<>all(allowed) then
  select data into body from public.player_journeys where player_id=uid;
  result:=public.bloomhaven_journey_houseplans(operation,args);
  if uid is null or result is null then return result;end if;
  select * into p from public.player_professions where player_id=uid;
  if p.chosen='Blacksmith' and operation='upgrade' then
   update public.player_journeys set data=jsonb_set(data,'{roleXP}',coalesce(data->'roleXP','{}'::jsonb)||jsonb_build_object('Blacksmith',coalesce((data#>>'{roleXP,Blacksmith}')::int,0)+12)) where player_id=uid;
  elsif p.chosen='Dragon Keeper' and operation in ('hatch','feed') and coalesce(body->'dragon','null'::jsonb) is distinct from coalesce((result->'dragon'),'null'::jsonb) then
   update public.player_journeys set data=jsonb_set(data,'{roleXP}',coalesce(data->'roleXP','{}'::jsonb)||jsonb_build_object('Dragon Keeper',coalesce((data#>>'{roleXP,Dragon Keeper}')::int,0)+case when operation='hatch' then 10 else 4 end)) where player_id=uid;
  elsif p.chosen='Explorer' and operation='gather' and coalesce((result->>'supplies')::int,0)>coalesce((body->>'supplies')::int,0) then
   update public.player_journeys set data=jsonb_set(data,'{roleXP}',coalesce(data->'roleXP','{}'::jsonb)||jsonb_build_object('Explorer',coalesce((data#>>'{roleXP,Explorer}')::int,0)+5)) where player_id=uid;
  end if;
  return result;
 end if;
 if uid is null then raise exception 'Sign in to use regional skills';end if;
 select chosen into chosen_role from public.player_professions where player_id=uid;
 insert into public.player_journeys(player_id) values(uid) on conflict do nothing;
 select * into j from public.player_journeys where player_id=uid for update;
 body:=j.data;
 if j.checkpoint is null or j.checkpoint->>'map' is distinct from place or not (body->'visited' ? place) then raise exception 'Reach the named regional site first';end if;
 if operation='fish' then
  if place<>'coral' or abs((j.checkpoint->>'x')::numeric-640)>42 or abs((j.checkpoint->>'y')::numeric-979)>50 then raise exception 'Cast from the Coral Islands fishing pier';end if;
 else
  if abs((j.checkpoint->>'x')::numeric-640)>42 or abs((j.checkpoint->>'y')::numeric-540)>42 then raise exception 'Approach the regional landmark first';end if;
 end if;
 if coalesce((body#>>array['cooldowns',operation])::bigint,0)>now_ms-12000 then raise exception 'That skill is recovering';end if;
 role_xp:=coalesce(body->'roleXP','{}'::jsonb);
 if operation='mine' then
  value:=coalesce((body->>'ore')::int,0); if value>=99 then raise exception 'Your ore pouch is full';end if;
  body:=jsonb_set(body,'{ore}',to_jsonb(value+1)); amount:=case when chosen_role='Miner' then 8 else 0 end;
 elsif operation='chop' then
  value:=coalesce((body->>'lumber')::int,0); if value>=99 then raise exception 'Your lumber stack is full';end if;
  body:=jsonb_set(body,'{lumber}',to_jsonb(value+1)); amount:=case when chosen_role='Lumberjack' then 8 else 0 end;
 elsif operation='fish' then
  value:=coalesce((body->>'fish')::int,0); if value>=99 then raise exception 'Your fish basket is full';end if;
  body:=jsonb_set(body,'{fish}',to_jsonb(value+1));
  select (farm->>'coins')::int into coins from public.player_saves where player_id=uid for update;
  update public.player_saves set farm=jsonb_set(farm,'{coins}',to_jsonb(coins+8)),revision=revision+1,updated_at=clock_timestamp() where player_id=uid;
  amount:=case when chosen_role='Fisherman' then 8 else 0 end;
 elsif operation='cast' then
  if coalesce(body->>'supplies','0')::int<1 then raise exception 'Bring a ration to focus your spell';end if;
  value:=coalesce((body->>'magic')::int,0); if value>=99 then raise exception 'Your arcane pouch is full';end if;
  body:=jsonb_set(jsonb_set(body,'{magic}',to_jsonb(value+1)),'{supplies}',to_jsonb((body->>'supplies')::int-1));
  amount:=case when chosen_role='Mage' then 8 else 0 end;
 elsif operation='adventure' then
  if coalesce(body->>'supplies','0')::int<1 then raise exception 'Bring a ration before setting out';end if;
  body:=jsonb_set(body,'{supplies}',to_jsonb((body->>'supplies')::int-1));
  value:=coalesce((body->>'adventures')::int,0)+1;body:=jsonb_set(body,'{adventures}',to_jsonb(value));
  select (farm->>'coins')::int into coins from public.player_saves where player_id=uid for update;
  update public.player_saves set farm=jsonb_set(farm,'{coins}',to_jsonb(coins+15)),revision=revision+1,updated_at=clock_timestamp() where player_id=uid;
  amount:=case when chosen_role='Knight' then 12 else 0 end;
 elsif operation='sanctuary' then
  if coalesce(body->'dragon','null'::jsonb)='null'::jsonb or coalesce(body->>'supplies','0')::int<2 then raise exception 'Bring your dragon and two rations to the sanctuary';end if;
  if (body->'dragon'->>'bond')::int>=12 then raise exception 'Your dragon is already fully bonded';end if;
  body:=jsonb_set(jsonb_set(jsonb_set(body,'{supplies}',to_jsonb((body->>'supplies')::int-2)),'{dragon,bond}',to_jsonb((body->'dragon'->>'bond')::int+1)),'{sanctuaryVisits}',to_jsonb(coalesce((body->>'sanctuaryVisits')::int,0)+1));
  amount:=case when chosen_role='Dragon Keeper' then 8 else 0 end;
 else amount:=0;
 end if;
 if amount>0 then role_xp:=jsonb_set(role_xp,array[chosen_role],to_jsonb(coalesce((role_xp->>chosen_role)::int,0)+amount),true);body:=jsonb_set(body,'{roleXP}',role_xp);end if;
 body:=jsonb_set(body,'{cooldowns}',coalesce(body->'cooldowns','{}'::jsonb));
 body:=jsonb_set(body,array['cooldowns',operation],to_jsonb(now_ms),true);
 update public.player_journeys set data=body where player_id=uid;
 return body||jsonb_build_object('checkpoint',j.checkpoint,'message',case operation when 'mine' then 'You mined a regional ore.' when 'chop' then 'You gathered sturdy lumber.' when 'fish' then 'A river fish joins your basket.' when 'cast' then 'A quiet spell revealed an arcane mote.' when 'adventure' then 'The trail is safe again. You found 15 coins.' else 'Your dragon rested at the sanctuary.' end);
end
$$;
revoke all on function public.bloomhaven_journey(text,jsonb) from public,anon,authenticated;
grant execute on function public.bloomhaven_journey(text,jsonb) to authenticated;
