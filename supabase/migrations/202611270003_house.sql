-- Account farmhouse extension. Keep the existing save rows and gameplay API.
alter function public.bloomhaven_save(text,bigint,jsonb) rename to bloomhaven_farm_v2;
revoke all on function public.bloomhaven_farm_v2(text,bigint,jsonb) from public, anon, authenticated;

create function public.bloomhaven_save(operation text, expected_revision bigint default null, args jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare
 uid uuid:=auth.uid();
 s public.player_saves;
 result jsonb;
 h jsonb;
 msg text:='';
 cmd text:=args->>'action';
 i int;
 ingredient int;
 keys int[];
 food_arrays int[][]:=array[[4,-1,-1],[0,1,2],[3,-1,-1],[5,6,7]];
 values_energy int[]:=array[22,42,19,48];
 meal_names text[]:=array['Cooked rice','Vegetable soup','Corn skillet','Island fruit bowl'];
 item_key text;
 pocket text;
 amount int;
 carried int;
 stored int;
 energy int;
 target_x numeric;
 target_y numeric;
 depositing boolean;
 changed boolean:=false;
begin
 if uid is null then raise exception 'Sign in to continue' using errcode='28000'; end if;
 if operation not in ('home','work','position') then
  return public.bloomhaven_farm_v2(operation,expected_revision,args);
 end if;
 select * into s from public.player_saves where player_id=uid for update;
 if not found then raise exception 'Load the farm first'; end if;
 h:=coalesce(s.farm->'home','{"chest":{},"energy":100,"food":[0,0,0,0]}'::jsonb);
 energy:=(h->>'energy')::int;
 if operation='position' then
  target_x:=(args->>'x')::numeric; target_y:=(args->>'y')::numeric;
  if args->>'map'='house' then
   if target_x is null or target_y is null or target_x not between 17 and 223 or target_y not between 41 and 155 then
    raise exception 'Invalid checkpoint';
   end if;
   update public.player_saves set position=jsonb_build_object('x',round(target_x,1),'y',round(target_y,1),'map','house'),updated_at=clock_timestamp() where player_id=uid;
   return public.bloomhaven_farm_v2('load',null,'{}');
  end if;
  return public.bloomhaven_farm_v2(operation,expected_revision,args);
 end if;
 if operation='work' then
  if s.position->>'map'='house' then
   return public.bloomhaven_farm_v2('load',null,'{}')||jsonb_build_object('message','Use tools inside the garden.');
  end if;
  if energy<2 then
   return public.bloomhaven_farm_v2('load',null,'{}')||jsonb_build_object('message','Rest at home or eat a meal to restore energy.');
  end if;
  result:=public.bloomhaven_farm_v2(operation,expected_revision,args);
  if (result->>'revision')::bigint>s.revision then
   h:=jsonb_set(h,'{energy}',to_jsonb(energy-2));
   update public.player_saves set farm=jsonb_set(farm,'{home}',h) where player_id=uid returning * into s;
   result:=jsonb_set(result,'{farm}',s.farm);
  end if;
  return result;
 end if;
 if cmd in ('rest','cook','transfer') and s.position->>'map' is distinct from 'house' then raise exception 'Enter the farmhouse first';end if;
 if expected_revision is distinct from s.revision then
  msg:='Progress changed in another session. Synced the latest save.';
 elsif cmd='rest' then
  h:=jsonb_set(h,'{energy}','100'); changed:=energy<100;msg:='You feel rested.';
 elsif cmd in ('cook','eat') then
  i:=(args->>'item')::int;
  if i is null or i not between 0 and 3 then raise exception 'Invalid meal'; end if;
  carried:=(h->'food'->>i)::int;
  if cmd='cook' then
   keys:=array[food_arrays[i+1][1],food_arrays[i+1][2],food_arrays[i+1][3]];
   foreach ingredient in array keys loop
    if ingredient>=0 and (s.farm->'produce'->>ingredient)::int<1 then msg:='You need more ingredients.';exit;end if;
   end loop;
   if msg='' then
    foreach ingredient in array keys loop
     if ingredient>=0 then s.farm:=jsonb_set(s.farm,array['produce',ingredient::text],to_jsonb((s.farm->'produce'->>ingredient)::int-1));end if;
    end loop;
    h:=jsonb_set(h,array['food',i::text],to_jsonb(carried+1));changed:=true;msg:=meal_names[i+1]||' prepared.';
   end if;
  elsif carried=0 then msg:='You do not have that meal.';
  elsif energy>=100 then msg:='Your energy is already full.';
  else
   h:=jsonb_set(h,array['food',i::text],to_jsonb(carried-1));
   h:=jsonb_set(h,'{energy}',to_jsonb(least(100,energy+values_energy[i+1])));changed:=true;msg:=meal_names[i+1]||' eaten.';
  end if;
 elsif cmd='transfer' then
  item_key:=args->>'id';amount:=(args->>'amount')::int;depositing:=args->>'deposit'='yes';
  if item_key is null or item_key !~ '^([sc][0-7]|f[0-3])$' or amount is null or amount<1 or amount>1000000 or depositing is null then raise exception 'Invalid transfer';end if;
  i:=right(item_key,1)::int;
  pocket:=case left(item_key,1) when 's' then 'seeds' when 'c' then 'produce' else 'food' end;
  carried:=case when pocket='food' then (h->'food'->>i)::int else (s.farm->pocket->>i)::int end;
  stored:=coalesce((h->'chest'->>item_key)::int,0);
  if depositing and carried<amount then msg:='You do not have that many.';
  elsif not depositing and stored<amount then msg:='The chest does not hold that many.';
  elsif depositing and stored=0 and (select count(*) from jsonb_object_keys(h->'chest'))>=40 then msg:='The chest is full.';
  else
   if not depositing then amount:=-amount;end if;
   if pocket='food' then h:=jsonb_set(h,array['food',i::text],to_jsonb(carried-amount));
   else s.farm:=jsonb_set(s.farm,array[pocket,i::text],to_jsonb(carried-amount));end if;
   if stored+amount=0 then h:=h#-array['chest',item_key];else h:=jsonb_set(h,array['chest',item_key],to_jsonb(stored+amount));end if;
   msg:=(case when depositing then 'Deposited ' else 'Withdrew ' end)||abs(amount)||'.';changed:=true;
  end if;
 else raise exception 'Invalid house action';
 end if;
 if changed then
  update public.player_saves set farm=jsonb_set(s.farm,'{home}',h),revision=revision+1,updated_at=clock_timestamp() where player_id=uid;
 end if;
 return public.bloomhaven_farm_v2('load',null,'{}')||jsonb_build_object('message',msg);
end
$$;
revoke all on function public.bloomhaven_save(text,bigint,jsonb) from public,anon,authenticated;
grant execute on function public.bloomhaven_save(text,bigint,jsonb) to authenticated;


