import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFile} from 'node:fs/promises'
import {PGlite} from '@electric-sql/pglite'
import {REGION_H,REGION_W,regions,outdoorsBlocked,trailEntry,trailGate,trailSite} from './regions'
import {H,W} from './world'
import {villagers,villageRoute,routine} from './villagers'

test('seven outdoor regions have over 16 times the original map area in walkable cells',()=>{
 let open=0
 for(const region of regions)for(let y=2;y<REGION_H;y+=4)for(let x=2;x<REGION_W;x+=4)if(!outdoorsBlocked(x,y,region.id))open+=16
 assert.ok(open>=W*H*16)
 for(const p of [trailEntry,trailGate,trailSite])assert.equal(outdoorsBlocked(p.x,p.y),false)
 assert.equal(regions.length,7)
})
test('20 named villagers visit a workplace and run distinct workday states',()=>{
 assert.equal(villagers.length,20)
 assert.equal(new Set(villagers.map(n=>n.name)).size,20)
 for(const n of villagers){
  const path=villageRoute(n.home,n.work)
  assert.ok(path.length>2,n.name)
  for(const [time,state] of [[400,'commute'],[510,'work'],[650,'break'],[680,'shopping'],[720,'social'],[1100,'return']] as const)
   assert.equal(routine(time,0,path)?.phase,state,n.name)
  assert.equal(routine(80,0,path),null)
 }
})
test('journey SQL saves discoveries and atomically validates hatch, feeding, and forge purchases',async()=>{
 const db=new PGlite(),uid='00000000-0000-4000-8000-000000000001'
 try{
  await db.exec(`create role anon;create role authenticated;create schema auth;
   create table auth.users(id uuid primary key);insert into auth.users values('${uid}');
   create function auth.uid() returns uuid language sql stable as 'select nullif(current_setting(''request.jwt.claim.sub'',true),'''')::uuid';
   create schema realtime;create table realtime.messages(extension text);
   create function realtime.topic() returns text language sql stable as 'select current_setting(''realtime.topic'',true)';
  `)
  for(const name of ['202611270001_farm_foundation.sql','202611270002_account_saves.sql','202611270003_house.sql','202611280004_kingdoms.sql','202611280005_professions.sql','202611280006_journeys.sql','202611280007_dragon_abilities.sql','202611280008_kingdom_safety.sql','202611280009_house_plans.sql','202611290010_roles_and_adventures.sql'])
   await db.exec(await readFile(new URL('../supabase/migrations/'+name,import.meta.url),'utf8'))
  await db.exec('set role anon')
  await assert.rejects(db.query("select public.bloomhaven_journey('read')"),/permission denied/)
  await db.exec(`reset role;set role authenticated;select set_config('request.jwt.claim.sub','${uid}',false)`)
  const run=async(operation:string,args={})=>(await db.query<{value:{supplies:number;visited:string[];finds:string[];dragon:{bond:number;name:string};tier:number;houseLevel:number;furniture:string[];ore:number;fish:number;adventures:number}}>('select public.bloomhaven_journey($1,$2::jsonb) value',[operation,JSON.stringify(args)])).rows[0].value
  await db.query("select public.bloomhaven_save('load')")
  await assert.rejects(run('travel',{region:'bogus'}),/Unknown trail/)
  assert.deepEqual((await run('travel',{region:'dragonreach'})).visited,['dragonreach'])
  await assert.rejects(run('hatch',{kind:0,name:'Ember'}),/sanctuary first/)
  await run('position',{region:'dragonreach',x:640,y:553})
  assert.equal((await run('gather',{region:'dragonreach'})).supplies,1)
  assert.equal((await run('gather',{region:'dragonreach'})).supplies,1)
  assert.equal((await run('hatch',{kind:1,name:'Ember'})).dragon.name,'Ember')
  await assert.rejects(run('hatch',{kind:0,name:'Another'}),/already have/)
  assert.equal((await run('feed')).dragon.bond,1)
  await assert.rejects(run('feed'),/ration/)
  await assert.rejects(run('scout'),/4 friendship/)
  await assert.rejects(run('flight',{region:'village'}),/10 friendship/)
  await db.exec('reset role')
  await db.query("update public.player_journeys set data=jsonb_set(data,'{dragon,bond}','10') where player_id=$1",[uid])
  await db.exec('set role authenticated')
  await assert.rejects(run('flight',{region:'coral'}),/Discover/)
  assert.equal((await run('scout')).supplies,1)
  await assert.rejects(run('scout'),/recovering/)
  await run('flight',{region:'village'})
  await assert.rejects(run('scout'),/outdoor region/)
  await run('flight',{region:'dragonreach'})
  await assert.rejects(db.query("select public.bloomhaven_journey_v6('read','{}')"),/permission denied/)
  assert.equal((await run('feed')).dragon.bond,11)
  await run('return')
  await db.query("select public.bloomhaven_save('position',null,$1::jsonb)",[JSON.stringify({x:202,y:296,map:'village'})])
  assert.equal((await run('upgrade')).tier,1)
  await assert.rejects(run('upgrade'),/more coins or trail rations/)
  assert.equal((await db.query<{coins:number}>("select (public.bloomhaven_save('load')->'farm'->>'coins')::int coins")).rows[0].coins,470)
  await assert.rejects(run('house'),/Go inside/)
  await db.query("select public.bloomhaven_save('position',null,$1::jsonb)",[JSON.stringify({x:142,y:145,map:'house'})])
  assert.equal((await run('house')).houseLevel,2)
  assert.equal((await run('house')).houseLevel,3)
  await assert.rejects(run('house'),/more coins/)
  assert.equal((await run('read')).houseLevel,3)
  assert.equal((await db.query<{coins:number}>("select (public.bloomhaven_save('load')->'farm'->>'coins')::int coins")).rows[0].coins,95)
  await db.exec('reset role')
  await db.query("update public.player_journeys set data=jsonb_set(data,'{supplies}','10') where player_id=$1",[uid])
  await db.exec('set role authenticated')
  const role=async(op:string,choice:string|null=null)=>(await db.query<{result:{chosen:string;xp:Record<string,number>}}>('select public.bloomhaven_profession($1,$2) result',[op,choice])).rows[0].result
  assert.equal((await role('choose','Miner')).chosen,'Miner')
  await run('travel',{region:'whisperwood'});await run('position',{region:'whisperwood',x:640,y:540})
  assert.equal((await run('mine',{region:'whisperwood'})).ore,1)
  assert.equal((await role('read')).xp.Miner,8)
  await assert.rejects(run('mine',{region:'whisperwood'}),/recovering/)
  await role('choose','Fisherman');await run('travel',{region:'coral'});await run('position',{region:'coral',x:640,y:1006})
  assert.equal((await run('fish',{region:'coral'})).fish,1)
  assert.equal((await role('read')).xp.Fisherman,8)
  await role('choose','Knight');await run('position',{region:'coral',x:640,y:540})
  const beforeCoins=(await db.query<{coins:number}>("select (public.bloomhaven_save('load')->'farm'->>'coins')::int coins")).rows[0].coins
  assert.equal((await run('adventure',{region:'coral'})).adventures,1)
  assert.equal((await db.query<{coins:number}>("select (public.bloomhaven_save('load')->'farm'->>'coins')::int coins")).rows[0].coins,beforeCoins+15)
  assert.equal((await role('read')).xp.Knight,12)
  await role('choose','Dragon Keeper');await run('position',{region:'coral',x:640,y:540});await run('sanctuary',{region:'coral'})
  assert.equal((await role('read')).xp['Dragon Keeper'],8)
  await run('travel',{region:'dragonreach'});await run('position',{region:'dragonreach',x:640,y:553})
  assert.equal((await run('gather',{region:'dragonreach'})).finds.includes('dragonreach'),true)
  await role('choose','Mage');await run('cast',{region:'dragonreach'})
  assert.equal((await role('read')).xp.Mage,8)
  await run('return');await db.query("select public.bloomhaven_save('position',null,$1::jsonb)",[JSON.stringify({x:142,y:145,map:'house'})])
  assert.deepEqual((await run('furnish',{item:'settee'})).furniture,['settee'])
  await assert.rejects(run('furnish',{item:'wallmap'}),/unlock/)
  assert.deepEqual((await run('read')).furniture,['settee'])
  await assert.rejects(db.query('select * from public.player_journeys'),/permission denied/)
 }finally{await db.close()}
})
