import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {test} from 'node:test'
import {PGlite} from '@electric-sql/pglite'
import type {KingdomDirectory} from './kingdom'
import {castleBlocked,castleEntry,keep} from './medieval'
import {blocked} from './world'
import {routine,villageRoute,villagers} from './villagers'

test('kingdom capacity, code permissions, garden persistence and session isolation',async()=>{
 const engine=new PGlite()
 const id=(n:number)=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0')
 try{
  await engine.exec(`
   create role anon; create role authenticated;
   create schema auth;
   create table auth.users(id uuid primary key);
   create function auth.uid() returns uuid language sql stable
    as 'select nullif(current_setting(''request.jwt.claim.sub'',true),'''')::uuid';
   create schema realtime;
   create table realtime.messages (extension text);
   alter table realtime.messages enable row level security;
   grant usage on schema realtime to authenticated;
   grant select, insert on realtime.messages to authenticated;
   create function realtime.topic() returns text language sql stable
    as 'select current_setting(''realtime.topic'',true)';
   insert into auth.users select ('00000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid from generate_series(1,10) i;
  `)
  for(const file of ['202611270001_farm_foundation.sql','202611270002_account_saves.sql','202611270003_house.sql','202611280004_kingdoms.sql','202611280005_professions.sql','202611280006_journeys.sql','202611280007_dragon_abilities.sql','202611280008_kingdom_safety.sql','202611280009_house_plans.sql','202611290010_roles_and_adventures.sql','202611290011_development_and_moderation.sql']){
   await engine.exec(await readFile(new URL('../supabase/migrations/'+file,import.meta.url),'utf8'))
  }
  await engine.exec('set role anon')
  await assert.rejects(engine.query("select public.bloomhaven_kingdom('list')"),/permission denied/)
  const login=async(n:number)=>{await engine.exec('reset role; set role authenticated');await engine.query("select set_config('request.jwt.claim.sub',$1,false)",[id(n)])}
  const rpc=async(op:string,args={})=>(await engine.query<{result:KingdomDirectory}>('select public.bloomhaven_kingdom($1,$2::jsonb) result',[op,JSON.stringify(args)])).rows[0].result
  await login(1)
  await engine.query("select public.bloomhaven_save('load')")
  type Progress={chosen:string;xp:Record<string,number>}
  const role=async(op:string,choice:string|null=null)=>(await engine.query<{result:Progress}>('select public.bloomhaven_profession($1,$2) result',[op,choice])).rows[0].result
  assert.equal((await role('read')).chosen,'Farmer')
  await assert.rejects(role('choose','Unlisted'),/listed profession/)
  await assert.rejects(role('keep'),/Reach Tala Keep/)
  assert.equal((await role('choose','Explorer')).chosen,'Explorer')
  await engine.query("select public.bloomhaven_save('position',null,$1::jsonb)",[JSON.stringify({map:'village',x:241,y:420})])
  assert.equal((await role('keep')).xp.Explorer,30)
  assert.equal((await role('keep')).xp.Explorer,30)
  assert.equal((await role('choose','Merchant')).xp.Explorer,30)
  await assert.rejects(engine.query('select * from public.player_professions'),/permission denied/)
  const created=(await rpc('create',{name:'Moon Orchard'})).active!
  assert.equal(created.capacity,8);assert.equal(created.online,0);assert.ok(created.code)
  await engine.query("select public.bloomhaven_journey('read','{}'::jsonb)")
  await role('choose','Village Leader')
  const develop=async(op:'read'|'build')=>(await engine.query<{result:{level:number;nextCoins:number;nextOre:number;nextLumber:number;message:string}}>('select public.bloomhaven_development($1,$2::jsonb) result',[op,'{}'])).rows[0].result
  assert.equal((await develop('read')).level,0)
  await engine.exec('reset role')
  await engine.query("update public.player_journeys set data=data||'{\"ore\":1,\"lumber\":1}'::jsonb where player_id=$1",[id(1)])
  await engine.exec('set role authenticated');await engine.query("select set_config('request.jwt.claim.sub',$1,false)",[id(1)])
  assert.equal((await develop('build')).level,1)
  assert.equal((await role('read')).xp['Village Leader'],15)
  await login(2);await assert.rejects(develop('read'),/Join a kingdom/)
  await login(1)
  const canAccess=async(topic?:string)=>{
   await engine.query("select set_config('realtime.topic',$1,false)",['kingdom:'+topic])
   await engine.exec("insert into realtime.messages values('presence')")
  }
  await canAccess(created.topic)
  const sid=id(10)
  assert.equal((await rpc('heartbeat',{id:created.id,session:sid})).active?.online,1)
  assert.equal((await rpc('heartbeat',{id:created.id,session:id(9)})).active?.online,1)
  assert.equal((await rpc('garden')).active?.garden,1)
  assert.equal((await rpc('garden')).active?.garden,1)
  assert.equal((await role('read')).xp.Builder,30)
  await login(2)
  assert.equal((await rpc('list')).rooms.some(room=>room.id===created.id),false)
  await assert.rejects(canAccess(created.topic),/row-level security/)
  await assert.rejects(rpc('join',{id:created.id}),/not found/)
  await assert.rejects(rpc('join',{code:'wrong'}),/not found/)
  await assert.rejects(rpc('garden'),/Join a kingdom/)
  await assert.rejects(engine.query('select * from public.kingdoms'),/permission denied/)
  const guest=(await rpc('join',{code:created.code})).active!
  assert.equal(guest.code,null)
  assert.equal(guest.garden,1)
  const social=async(op:string,args={})=>(await engine.query<{result:{hidden:string[];roster:{id:string;blocked:boolean}[];inbox:{preset:string}[]}}>('select public.bloomhaven_social($1,$2::jsonb) result',[op,JSON.stringify(args)])).rows[0].result
  await assert.rejects(social('greet',{player:id(10),preset:'hello'}),/not in your kingdom/)
  await assert.rejects(social('greet',{player:id(1),preset:'custom text'}),/preset/)
  await social('greet',{player:id(1),preset:'hello'})
  await assert.rejects(social('greet',{player:id(1),preset:'thanks'}),/Wait/)
  await login(1)
  assert.equal((await social('list')).inbox[0]?.preset,'hello')
  assert.deepEqual((await social('block',{player:id(2)})).hidden,[id(2)])
  assert.deepEqual((await social('list')).inbox,[])
  await login(2)
  assert.deepEqual((await social('list')).hidden,[id(1)])
  assert.deepEqual((await social('list')).roster,[])
  await assert.rejects(social('greet',{player:id(1),preset:'thanks'}),/unavailable/)
  await login(1)
  await social('report',{player:id(2),category:'harassment'})
  await assert.rejects(engine.query('select * from public.kingdom_reports'),/permission denied/)
  await engine.exec('reset role')
  await engine.query('insert into public.kingdom_moderators values($1)',[id(1)])
  await engine.exec('set role authenticated');await engine.query("select set_config('request.jwt.claim.sub',$1,false)",[id(1)])
  const moderate=async(op:'list'|'resolve',args={})=>(await engine.query<{result:{reports:{id:number;status:string;note:string|null}[]}}>('select public.bloomhaven_moderation($1,$2::jsonb) result',[op,JSON.stringify(args)])).rows[0].result
  const queue=await moderate('list');assert.equal(queue.reports.length,1);assert.equal(queue.reports[0].status,'open')
  await moderate('resolve',{id:queue.reports[0].id,status:'actioned',note:'Reviewed and handled'})
  assert.equal((await moderate('list')).reports[0].note,'Reviewed and handled')
  await login(2);await assert.rejects(moderate('list'),/Moderator access/)
  await login(1)
  assert.deepEqual((await social('unblock',{player:id(2)})).hidden,[])
  await login(2)
  await canAccess(guest.topic)
  assert.equal((await rpc('heartbeat',{id:guest.id,session:sid})).active?.online,2)
  assert.equal((await rpc('garden')).active?.garden,2)
  for(let n=3;n<=8;n++){await login(n);await rpc('join',{code:created.code})}
  await login(9);await assert.rejects(rpc('join',{code:created.code}),/membership limit/)
  await login(2);assert.equal((await rpc('leave')).active,null)
  await assert.rejects(canAccess(guest.topic),/row-level security/)
  await login(1)
  const rotated=(await rpc('list')).active!
  assert.notEqual(rotated.topic,guest.topic)
  assert.equal(rotated.online,1)
  assert.equal(rotated.garden,2)
  await assert.rejects(canAccess(guest.topic),/row-level security/)
  await canAccess(rotated.topic)
  await rpc('disconnect',{id:rotated.id,session:sid})
  assert.equal((await rpc('list')).active?.online,1)
  await rpc('disconnect',{id:rotated.id,session:id(9)})
  assert.equal((await rpc('list')).active?.online,0)
  await login(9)
  assert.equal((await rpc('join',{code:created.code})).active?.members,8)
 }finally{await engine.close()}
})

test('Tala Keep entry and villager schedules use walkable map positions',()=>{
 assert.equal(blocked(keep.x,keep.y+10),false)
 assert.equal(castleBlocked(castleEntry.x,castleEntry.y),false)
 assert.equal(castleBlocked(144,50),true)
 for(const npc of villagers){
  const path=villageRoute(npc.home,npc.work)
  assert.ok(path.length>2,npc.name)
  for(const point of path.slice(1))assert.equal(blocked(point.x,point.y),false,npc.name)
  assert.equal(routine(0,0,path),null)
  assert.equal(routine(390,0,path)?.walking,true)
  assert.equal(routine(720,0,path)?.walking,false)
 }
})
