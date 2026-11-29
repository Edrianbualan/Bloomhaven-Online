create function public.bloomhaven_bakery(item text)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare uid uuid:=auth.uid(); s public.player_saves; h jsonb; coins int; energy int; cost int; restore int; label text;
begin
 if uid is null then raise exception 'Sign in to visit the Hearth Bakery';end if;
 if item not in ('seed-roll','honey-loaf') then raise exception 'Choose a bakery item';end if;
 select * into s from public.player_saves where player_id=uid for update;
 if not found then raise exception 'Load the farm first';end if;
 h:=coalesce(s.farm->'home','{"chest":{},"energy":100,"food":[0,0,0,0]}'::jsonb);
 coins:=(s.farm->>'coins')::int;energy:=(h->>'energy')::int;
 cost:=case item when 'seed-roll' then 12 else 20 end;
 restore:=case item when 'seed-roll' then 15 else 30 end;
 label:=case item when 'seed-roll' then 'Seeded oat roll' else 'Honey moon loaf' end;
 if energy>=100 then raise exception 'Your energy is already full';end if;
 if coins<cost then raise exception 'You need more coins';end if;
 update public.player_saves set farm=jsonb_set(jsonb_set(farm,'{coins}',to_jsonb(coins-cost)),'{home}',jsonb_set(h,'{energy}',to_jsonb(least(100,energy+restore)))),revision=revision+1,updated_at=clock_timestamp() where player_id=uid;
 return public.bloomhaven_save('load',null,'{}'::jsonb)||jsonb_build_object('message',label||' restored up to '||restore||' energy.');
end
$$;
revoke all on function public.bloomhaven_bakery(text) from public,anon,authenticated;
grant execute on function public.bloomhaven_bakery(text) to authenticated;
