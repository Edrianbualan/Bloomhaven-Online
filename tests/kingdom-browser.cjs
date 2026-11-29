const {chromium}=require('playwright-core')
const {PGlite}=require('@electric-sql/pglite')
const {WebSocketServer}=require('ws')
const {createServer}=require('node:http')
const {readFile,readdir}=require('node:fs/promises')
const {join}=require('node:path')
const assert=require('node:assert/strict')
const app=process.env.BLOOMHAVEN_TEST_APP||'http://localhost:3281/'
const users=['Tala','Ivo'].map((name,i)=>({id:'00000000-0000-4000-8000-00000000000'+(i+1),name,email:name.toLowerCase()+'@example.invalid'}))
const encoded=stat=>Buffer.from(JSON.stringify(stat)).toString('base64url')
const jwt=id=>encoded({alg:'HS256',typ:'JWT'})+'.'+encoded({sub:id,exp:Math.floor(Date.now()/1000)+3600,role:'authenticated'})+'.fixture'
const identity=token=>{try{return JSON.parse(Buffer.from(token.split('.')[1],'base64url')).sub}catch{return ''}}
const send=(ws,...data)=>{if(ws.readyState===1)ws.send(JSON.stringify(data))}
const testPassword='Village-test9'
;(async()=>{
 const db=new PGlite()
 await db.exec("create role anon; create role authenticated; create schema auth; create table auth.users(id uuid primary key); create function auth.uid() returns uuid language sql stable as 'select nullif(current_setting(''request.jwt.claim.sub'', true),'''')::uuid'; create schema realtime; create table realtime.messages(extension text); create function realtime.topic() returns text language sql stable as 'select current_setting(''realtime.topic'',true)'")
 for(const u of users)await db.query('insert into auth.users values($1)',[u.id])
 const dir=join(__dirname,'../supabase/migrations')
 for(const name of (await readdir(dir)).sort())await db.exec(await readFile(join(dir,name),'utf8'))
 let queue=Promise.resolve()
 const sql=(id,fn)=>{
  const run=queue.then(()=>db.transaction(async tx=>{
   await tx.exec('set local role authenticated')
   await tx.query("select set_config('request.jwt.claim.sub',$1,true)",[id])
   return fn(tx)
  }))
  queue=run.catch(()=>{})
  return run
 }
 for(const u of users)await sql(u.id,tx=>tx.query("select public.bloomhaven_save('profile',null,$1::jsonb)",[JSON.stringify({username:u.name,appearance:u.name==='Ivo'?3:0})]))
 const rpc=(id,fn,args)=>sql(id,async tx=>{
  const p=fn==='bloomhaven_save'?[args.operation,args.expected_revision,JSON.stringify(args.args)]:fn==='bloomhaven_profession'?[args.operation,args.choice]:fn==='bloomhaven_bakery'?[args.item]:[args.operation,JSON.stringify(args.args)]
  return (await tx.query('select public.'+fn+(p.length===3?'($1,$2,$3::jsonb)':fn==='bloomhaven_profession'?'($1,$2)':p.length===1?'($1)':'($1,$2::jsonb)')+' as result',p)).rows[0].result
 })
 await rpc(users[0].id,'bloomhaven_journey',{operation:'read',args:{}})
 await rpc(users[0].id,'bloomhaven_profession',{operation:'choose',choice:'Village Leader'})
 await db.query("update public.player_journeys set data=data||'{\"ore\":5,\"lumber\":5}'::jsonb where player_id=$1",[users[0].id])
 const sockets=new WebSocketServer({noServer:true}),rooms=new Map(),positions=[]
 const sendPresence=topic=>{
  const group=rooms.get(topic)
  if(!group)return
  const snapshot={}
  for(const [,entry] of group)if(entry.presence)snapshot[entry.key]={metas:[{phx_ref:entry.ref,player:entry.id}]}
  for(const [ws,entry] of group)send(ws,entry.ref,null,topic,'presence_state',snapshot)
 }
 const leave=(ws,topic)=>{
  const group=rooms.get(topic)
  if(!group)return
  group.delete(ws);sendPresence(topic)
 }
 sockets.on('connection',ws=>{
  ws.on('close',()=>{for(const topic of rooms.keys())leave(ws,topic)})
  ws.on('message',async(buf,binary)=>{
   try{
    let joinRef,ref,topic,event,data
    if(binary){
     assert.equal(buf[0],3)
     let offset=7
     const field=size=>{const out=buf.subarray(offset,offset+size).toString();offset+=size;return out}
     joinRef=field(buf[1]);ref=field(buf[2]);topic=field(buf[3]);const userEvent=field(buf[4]);field(buf[5])
     event='broadcast';data={type:'broadcast',event:userEvent,payload:JSON.parse(buf.subarray(offset).toString())}
    }else [joinRef,ref,topic,event,data]=JSON.parse(buf.toString())
    const reply=(status='ok',response={})=>send(ws,joinRef,ref,topic,'phx_reply',{status,response})
    if(event==='heartbeat'){reply();return}
    if(event==='phx_join'){
     const id=identity(data.access_token||''),channel=topic.replace(/^realtime:/,'')
     const allowed=users.some(u=>u.id===id)&&data.config.private&&await sql(id,async tx=>(await tx.query('select public.bloomhaven_room_access($1) ok',[channel])).rows[0].ok)
     if(!allowed){reply('error',{reason:'Unauthorized'});return}
     if(!rooms.has(topic))rooms.set(topic,new Map())
     rooms.get(topic).set(ws,{id,key:data.config.presence.key,ref,ws})
     reply();sendPresence(topic);return
    }
    const group=rooms.get(topic),entry=group?.get(ws)
    if(!entry)return
    if(event==='phx_leave'){reply();leave(ws,topic);return}
    if(event==='presence'){
     entry.presence=data.event==='track';reply();sendPresence(topic);return
    }
    if(event==='broadcast'){
     if(data.event==='move')positions.push({...data.payload,topic})
     for(const [other,peer] of group)if(other!==ws)send(other,peer.ref,null,topic,'broadcast',data)
    }
   }catch(e){console.error('Protocol fixture error',e)}
  })
 })
 const server=createServer(async(req,res)=>{
  const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'GET,POST,OPTIONS','Content-Type':'application/json'}
  const json=(status,data)=>res.writeHead(status,headers).end(JSON.stringify(data))
  if(req.method==='OPTIONS'){res.writeHead(204,headers).end();return}
  const body=[];for await(const part of req)body.push(part)
  const data=body.length?JSON.parse(Buffer.concat(body).toString()):{}
  const path=new URL(req.url,'http://localhost').pathname
  try{
   if(path.endsWith('/token')){
    const u=users.find(u=>data.email===u.email)
    if(!u||data.password!==testPassword){json(400,{message:'Invalid test login'});return}
    json(200,{access_token:jwt(u.id),token_type:'bearer',refresh_token:'test-'+u.name,expires_in:3600,user:{id:u.id,email:u.email,role:'authenticated',aud:'authenticated',created_at:new Date().toISOString(),user_metadata:{}}});return
   }
   const fn=path.split('/').at(-1)
   if(['bloomhaven_save','bloomhaven_kingdom','bloomhaven_profession','bloomhaven_journey','bloomhaven_social','bloomhaven_development','bloomhaven_moderation','bloomhaven_bakery'].includes(fn)){
    const id=identity(req.headers.authorization||'')
    if(!users.some(u=>u.id===id)){json(401,{message:'Test session required'});return}
    json(200,await rpc(id,fn,data));return
   }
   json(404,{message:'Unknown fixture route'})
  }catch(e){json(400,{message:e.message})}
 })
 server.on('upgrade',(req,socket,head)=>sockets.handleUpgrade(req,socket,head,ws=>sockets.emit('connection',ws,req)))
 await new Promise(resolve=>server.listen(3282,'127.0.0.1',resolve))
 const b=await chromium.launch({...(process.env.BLOOMHAVEN_TEST_BROWSER?{executablePath:process.env.BLOOMHAVEN_TEST_BROWSER}:{}),args:['--disable-webgl']})
 const errors=[]
 const start=async(u)=>{
  const ctx=await b.newContext({viewport:{width:1360,height:850}})
  await ctx.addInitScript(()=>{
   const fill=CanvasRenderingContext2D.prototype.fillText
   window.drawnNames=[]
   CanvasRenderingContext2D.prototype.fillText=function(text,...rest){if(text==='Tala'||text==='Ivo')window.drawnNames.push(text);return fill.call(this,text,...rest)}
  })
  const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(22000)
  await p.goto(app,{timeout:60000})
  await p.getByRole('button',{name:'Sign in',exact:true}).click()
  await p.getByLabel('Email').fill(u.email);await p.getByLabel('Password',{exact:true}).fill(testPassword)
  await p.getByRole('button',{name:'Sign in',exact:true}).click()
  await nav(p)
  await p.getByText('Tala Commons',{exact:true}).waitFor()
  return p
 }
 const nav=async p=>await p.locator('nav.shortcuts').getByRole('button',{name:/Kingdoms|Willow Court|Tala Commons/}).click()
 const close=async p=>await p.getByRole('button',{name:'Close',exact:true}).click()
 const waitName=(p,name)=>p.waitForFunction(n=>window.drawnNames.includes(n),name)
 try{
  let a=await start(users[0]);const p=await start(users[1])
  const restartAt=async(x,y)=>{
   await a.context().close()
   await p.waitForTimeout(750)
   await rpc(users[0].id,'bloomhaven_save',{operation:'position',expected_revision:null,args:{x,y,map:'village'}})
   a=await start(users[0]);await close(a)
  }
  await a.getByRole('button',{name:'Join',exact:true}).click()
  await a.getByText('Connected · 1/8 online',{exact:true}).waitFor()
  await a.getByRole('button',{name:'Leave kingdom'}).click()
  await a.locator('summary').filter({hasText:'Create private kingdom'}).click()
  await a.getByLabel('Kingdom name').pressSequentially('Willow Court')
  await a.getByLabel('Description').fill('Test garden')
  await a.getByRole('button',{name:'Create private kingdom',exact:true}).click()
  const code=await a.getByLabel('Invitation code',{exact:true}).inputValue()
  assert.match(code,/^[0-9a-f]{32}$/)
  await p.getByLabel('Join by invitation code').fill('badcode')
  await p.getByRole('button',{name:'Join by code'}).click()
  await p.getByRole('alert').filter({hasText:'not found'}).waitFor()
  await p.getByLabel('Join by invitation code').fill(code)
  await p.getByRole('button',{name:'Join by code'}).click()
  await Promise.all([a,p].map(page=>page.getByText('Connected · 2/8 online',{exact:true}).waitFor()))
  const privacyButton='Kingdom safety and greetings'
  await p.getByRole('button',{name:privacyButton}).click()
  await p.getByRole('button',{name:'Send greeting'}).click()
  await p.getByText('Greeting sent.',{exact:true}).waitFor()
  await a.getByRole('button',{name:privacyButton}).click()
  await a.getByText('Ivo · Hello!',{exact:true}).waitFor()
  await a.getByRole('button',{name:'Report',exact:true}).click()
  await a.getByRole('button',{name:'Submit report'}).click()
  await a.getByText('Report saved.',{exact:true}).waitFor()
  await a.getByRole('button',{name:'Block',exact:true}).click()
  await a.getByRole('button',{name:'Unblock',exact:true}).waitFor()
  await p.getByText('No other members are available.',{exact:true}).waitFor()
  await a.getByRole('button',{name:'Unblock',exact:true}).click()
  await a.getByRole('button',{name:'Block',exact:true}).waitFor()
  await Promise.all([close(a),close(p)])
  await waitName(a,'Ivo');await waitName(p,'Tala')
  await nav(a);await a.getByText(/Community works/).waitFor();await a.getByRole('button',{name:'Contribute materials'}).click();await a.getByText('Community works · Stone market arcade',{exact:true}).waitFor();await close(a)
  await a.keyboard.down('w');await a.waitForTimeout(360);await a.keyboard.up('w')
  const samples=positions.filter(d=>d.player===users[0].id)
  assert.ok(samples.some(d=>d.moving));assert.ok(new Set(samples.map(d=>d.y)).size>1)
  assert.ok(positions.some(d=>d.player===users[1].id&&d.outfit===3))
  const realm=(await rpc(users[0].id,'bloomhaven_kingdom',{operation:'list',args:{}})).active
  await restartAt(577,375);await a.locator('.feedback').filter({hasText:'Royal garden'}).waitFor();await a.keyboard.press('e');await a.getByRole('button',{name:'Plant a flower'}).click();await a.getByRole('button',{name:'Already planted'}).waitFor();await close(a)
  await nav(p);await p.getByText('Royal garden · 1/8 planting contributions',{exact:true}).waitFor()
  await p.getByRole('button',{name:'Leave kingdom'}).click()
  await p.getByText('Visit a kingdom',{exact:true}).waitFor()
  await nav(a);await a.getByText('Connected · 1/8 online',{exact:true}).waitFor()
  const rotated=(await rpc(users[0].id,'bloomhaven_kingdom',{operation:'list',args:{}})).active
  assert.notEqual(rotated.topic,realm.topic)
  await p.getByLabel('Join by invitation code').fill(code)
  await p.getByRole('button',{name:'Join by code'}).click()
  await a.getByText('Connected · 2/8 online',{exact:true}).waitFor()
  const olderSession=positions.filter(x=>x.player===users[1].id).at(-1)?.session
  await p.reload();await p.locator('canvas').waitFor()
  await a.getByText('Connected · 2/8 online',{exact:true}).waitFor()
  for(let i=0;i<20&&!positions.some(x=>x.player===users[1].id&&x.session!==olderSession);i++)await p.waitForTimeout(250)
  assert.ok(positions.some(x=>x.player===users[1].id&&x.session!==olderSession))
  await close(a)
  await a.getByRole('button',{name:'Settings',exact:true}).click()
  await a.getByRole('button',{name:'Professions',exact:true}).click()
  await a.locator('.item').filter({hasText:'Explorer'}).getByRole('button',{name:'Choose'}).click()
  await a.locator('.item').filter({hasText:'Explorer'}).getByRole('button',{name:'Selected'}).waitFor()
  await restartAt(241,420);await a.locator('.feedback').filter({hasText:'Enter Tala Keep'}).waitFor()
  await a.keyboard.press('e');await a.locator('.subtitle').filter({hasText:'TALA KEEP'}).waitFor()
  await a.getByRole('button',{name:'Settings',exact:true}).click()
  await a.getByRole('button',{name:'Professions',exact:true}).click()
  await a.getByText('Explorer · Level 2',{exact:true}).waitFor()
  for(let i=0;i<12&&!positions.some(x=>x.player===users[0].id&&x.map==='castle');i++)await p.waitForTimeout(250)
  assert.ok(positions.some(x=>x.player===users[0].id&&x.map==='castle'))
  await close(a);await a.keyboard.press('e');await a.locator('.feedback').filter({hasText:'Enter Tala Keep'}).waitFor()
  await a.keyboard.press('j')
  await a.getByRole('dialog',{name:'World atlas'}).waitFor()
  await close(a)
  const firstUser=users[0].id,secondUser=users[1].id
  const moveToSanctuary=async id=>{
   await rpc(id,'bloomhaven_journey',{operation:'travel',args:{region:'dragonreach'}})
   await rpc(id,'bloomhaven_journey',{operation:'position',args:{region:'dragonreach',x:640,y:555}})
  }
  await a.context().close();await p.context().close()
  await new Promise(resolve=>setTimeout(resolve,750))
  await moveToSanctuary(firstUser);await moveToSanctuary(secondUser)
  a=await start(users[0]);const dragonPeer=await start(users[1]);await close(a);await close(dragonPeer)
  await a.locator('.feedback').filter({hasText:'Dragon sanctuary'}).waitFor()
  await a.keyboard.press('e');await a.getByRole('button',{name:'Gather ration'}).click()
  await a.getByLabel('Dragon name').pressSequentially('Wassa')
  await a.getByRole('button',{name:'Hatch egg'}).click()
  await a.getByRole('button',{name:'Manage dragon'}).waitFor()
  await close(a)
  await waitName(dragonPeer,'Tala')
  for(let i=0;i<16&&!positions.some(x=>x.player===firstUser&&x.map==='dragonreach'&&x.dragon?.kind===0);i++)await a.waitForTimeout(250)
  assert.ok(positions.some(x=>x.player===firstUser&&x.map==='dragonreach'&&x.dragon?.kind===0))
  assert.equal((await rpc(firstUser,'bloomhaven_journey',{operation:'read',args:{}})).dragon.name,'Wassa')
  assert.equal((await rpc(secondUser,'bloomhaven_journey',{operation:'read',args:{}})).dragon,null)
  assert.deepEqual(errors,[])
  console.log('PASS two signed-in Edge browser sessions: public join, private creation, rejected bad invitation, accepted code, presence, remote canvas names, movement and outfit broadcast, shared garden and tiered community construction, leave, topic rotation, rejoin, reload, castle entry and exit, Explorer level, cloud dragon hatching, companion broadcast, separate dragon ownership, greetings, reporting, blocking, and unblocking.')
 }finally{
  await b.close();for(const ws of sockets.clients)ws.terminate();await new Promise(resolve=>server.close(resolve));await db.close()
 }
})().catch(e=>{console.error(e);process.exitCode=1})

