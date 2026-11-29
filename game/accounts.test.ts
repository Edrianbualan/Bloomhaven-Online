import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {test} from 'node:test'
import {PGlite} from '@electric-sql/pglite'
import type {Save} from './cloud'

const alice='00000000-0000-4000-8000-000000000001'
const ben='00000000-0000-4000-8000-000000000002'

test('additive migrations isolate saves and enforce server-owned changes',async()=>{
 const db=new PGlite()
 try{
  await db.exec(`
    create role anon;
    create role authenticated;
    create schema auth;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable
      as 'select nullif(current_setting(''request.jwt.claim.sub'', true),'''')::uuid';
    insert into auth.users values ('${alice}'), ('${ben}');
  `)
  for(const name of ['202611270001_farm_foundation.sql','202611270002_account_saves.sql','202611270003_house.sql','202611290012_hearth_bakery.sql']){
   await db.exec(await readFile(new URL('../supabase/migrations/'+name,import.meta.url),'utf8'))
  }
  await db.exec('set role anon')
  await assert.rejects(db.query("select public.bloomhaven_save('load')"),/permission denied/)
  await assert.rejects(db.query("select public.bloomhaven_bakery('seed-roll')"),/permission denied/)
  async function signIn(id:string){
   await db.exec('reset role; set role authenticated')
   await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id])
  }
  async function run(action:string,revision:number|null=null,args={}){
   const result=await db.query<{save:Save}>('select public.bloomhaven_save($1,$2,$3::jsonb) as save',[action,revision,JSON.stringify(args)])
   return result.rows[0].save
  }
  await signIn(alice)
  let save=await run('load')
  assert.equal(save.farm.coins,500)
  assert.equal(save.farm.plots.length,48)
  save=await run('profile',null,{username:'Tala',appearance:2})
  assert.equal(save.username,'Tala')
  assert.equal(save.appearance.outfit,2)
  save=await run('import_layout',0,{soil:Array.from({length:48},(_,i)=>i===40),coins:100000})
  assert.equal(save.farm.plots[40].soil,true)
  assert.equal(save.farm.coins,500)
  assert.match((await run('import_layout',save.revision,{soil:[]})).message,/fresh/)
  save=await run('work',save.revision,{tile:40,tool:1,seed:0})
  assert.equal(save.farm.seeds[0],7)
  save=await run('work',save.revision,{tile:40,tool:2,watered:1})
  assert.equal(save.farm.plots[40].watered,save.serverTime)
  let next=await run('work',save.revision,{tile:40,tool:3})
  assert.equal(next.revision,save.revision)
  assert.equal(next.farm.produce[0],0)
  next=await run('work',save.revision,{tile:0,tool:3})
  assert.equal(next.farm.produce[0],1)
  const sold=await run('sell',next.revision,{item:0,price:9999,quantity:9})
  assert.equal(sold.farm.coins,528)
  assert.equal(sold.farm.produce[0],0)
  assert.match((await run('sell',next.revision,{item:0})).message,/another session/)
  assert.equal((await run('sell',sold.revision,{item:0})).farm.coins,528)
  await assert.rejects(run('buy',sold.revision,{item:-1}),/Invalid item/)
  await assert.rejects(run('position',null,{x:4000,y:300}),/Invalid checkpoint/)
  await run('position',null,{x:435,y:330})
  await assert.rejects(db.query("update public.player_saves set farm='{}'"),/permission denied/)
  await signIn(ben)
  assert.equal((await run('load')).farm.coins,500)
  const visibility=await db.query<{player_id:string}>('select player_id from public.player_saves')
  assert.deepEqual(visibility.rows.map(row=>row.player_id),[ben])
  await signIn(alice)
  save=await run('load')
  assert.equal(save.farm.coins,528)
  assert.deepEqual(save.position,{x:435,y:330,map:'village'})
  await assert.rejects(run('home',save.revision,{action:'rest'}),/Enter the farmhouse/)
  await run('position',null,{x:120,y:144,map:'house'})
  let inside=await run('home',save.revision,{action:'transfer',id:'s0',amount:3,deposit:'yes'})
  assert.equal(inside.farm.home?.chest.s0,3)
  assert.equal(inside.farm.seeds[0],4)
  assert.match((await run('home',save.revision,{action:'transfer',id:'s0',amount:3,deposit:'yes'})).message,/another session/)
  inside=await run('home',inside.revision,{action:'transfer',id:'s0',amount:3,deposit:'no'})
  assert.equal(inside.farm.seeds[0],7)
  assert.deepEqual(inside.farm.home?.chest,{})
  assert.deepEqual(inside.position,{x:120,y:144,map:'house'})
  assert.match((await run('home',inside.revision,{action:'cook',item:1})).message,/ingredients/)
  assert.match((await run('work',inside.revision,{tile:1,tool:3})).message,/garden/)
  assert.equal(inside.farm.home?.energy,94)
  await db.exec('reset role')
  await db.query("update public.player_saves set farm=jsonb_set(farm,'{produce}','[1,1,1,0,0,0,0]') where player_id=$1",[alice])
  await signIn(alice)
  inside=await run('home',inside.revision,{action:'cook',item:1})
  assert.deepEqual(inside.farm.produce.slice(0,3),[0,0,0])
  assert.equal(inside.farm.home?.food[1],1)
  inside=await run('home',inside.revision,{action:'eat',item:1})
  assert.equal(inside.farm.home?.energy,100)
  assert.equal(inside.farm.home?.food[1],0)
  assert.equal((await run('home',inside.revision,{action:'rest'})).farm.home?.energy,100)
  await db.exec('reset role')
  await db.query("update public.player_saves set farm=jsonb_set(farm,'{home,energy}','85') where player_id=$1",[alice])
  await signIn(alice)
  const bakery=(await db.query<{save:Save}>("select public.bloomhaven_bakery('seed-roll') as save")).rows[0].save
  assert.equal(bakery.farm.home?.energy,100)
  assert.equal(bakery.farm.coins,516)
  await assert.rejects(db.query("select public.bloomhaven_bakery('mystery')"),/bakery item/)
  await assert.rejects(db.query("select public.bloomhaven_farm_v2('load')"),/permission denied/)
 }finally{await db.close()}
})



