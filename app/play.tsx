'use client'
import {useEffect,useRef,useState} from 'react'
import {crops,fresh,trade,work,type Farm} from '../game/farm'
import type {GameActions,Controls,Checkpoint} from '../game/engine'
import {H,W,spawn} from '../game/world'
import {profession,type Cloud,type Profession,type ProfessionProgress} from '../game/cloud'
import {professionLevel,professions} from '../game/professions'
import {home,homeAction,recipes} from '../game/home'
import {furnitureCatalog,room} from '../game/house'
import {Backpack} from './backpack'
import {ignoreGameplayKey} from '../game/input'
import {SocialPanel} from './social-panel'
import {social,type SocialArgs,type SocialOp,type SocialView} from '../game/social'
import {development as developmentApi,moderation as moderationApi,type Development,type ModerationOp,type ModerationView} from '../game/development'
import {buyBakedGood,type BakedGood} from '../game/bakery'
import {KingdomPanel} from './kingdom-panel'
import {connectKingdom,kingdom,type Action,type KingdomArgs,type KingdomDirectory,type LinkStatus,type Peer} from '../game/kingdom'
import {castleRoom,hallFixtures,keep} from '../game/medieval'
import {gameMinute,villagers} from '../game/villagers'
import {gate,regionById,regions,trailEntry,trailGate,type RegionId} from '../game/regions'
import {blades,dragonFlightAllowed,dragonStage,houseLevels,journey,newJourney,species,type Journey,type JourneyOp,type JourneyArgs} from '../game/journey'
const key='bloomhaven-mal-1'
const names=['Hoe','Seeds','Water','Harvest']
const goals=['Find your feet','Prepare a rough plot','Plant your first seed','Water a seedling','Pick a ripe crop','Buy seeds from Lina','Sell a crop to Lina']
const help=['Walk with WASD or the arrow keys.','Equip the hoe and work a grassy tile in the bottom two garden rows.','Equip seeds and work an empty, tilled tile.','Equip your watering can and water a planted tile.','Equip the basket to harvest a ripe crop. The top row has ripe crops ready.','Follow the path northeast to Lina’s stall. Press E to talk.','Bring your produce to Lina’s stall and select Sell.']
const art=[
 ['........','....ss..','...sSSs.','.....s..','....w...','...w....','..W.....','.w......'],
 ['..wwww..','.wYYYYw.','.wYggYw.','.wYgYYw.','.wYggYw.','.wYYgYw.','.wYYYYw.','..wwww..'],
 ['........','...sss..','..s...s.','.sBBBBs.','ssbBBBs.','.sbBBBs.','..ssss..','........'],
 ['........','...ww...','..w..w..','.wYYYYw.','.wYwYYw.','..wYYw..','..wwww..','........'],
 ['...YY...','..YWWY..','.YWWwwY.','.YWwWwY.','.YwWWwY.','..YwwY..','...YY...','........'],
 ['........','..g..g..','...gg...','....g...','...gg...','..g..g..','........','........'],
 ['..wwww..','.wYYYYw.','.wYwwYw.','.wYwYYw.','.wYwwYw.','.wYYYYw.','..wwww..','........'],
 ['...YY...','.Y.YY.Y.','..YYYY..','YYYYYYYY','..YYYY..','.Y.YY.Y.','...YY...','........'],
 ['.s.s..s.','.s.s..s.','.s.s..s.','.ssssss.','.s.s..s.','.s.s..s.','.s.s..s.','........'],
 ['...g.g..','....gg..','...gg...','..wCCC..','.wCCCC..','.wCCw...','wCCw....','.ww.....'],
 ['........','..CCC...','..C.CC..','.sYYYYs.','.sBBBBs.','..sBBs..','...ss...','........'],
]
const ink:Record<string,string>={s:'#313844',S:'#c1d4d0',w:'#704830',W:'#ddb175',Y:'#f4ca79',b:'#3b6470',B:'#81c0c5',g:'#71a75d'}
function Icon({n,size=28,color='#d6945b'}:{n:number;size?:number;color?:string}){
 return <span aria-hidden="true" className="icon" style={{width:size,height:size}}>{art[n].flatMap((row,y)=>Array.from(row,(pixel,x)=>(ink[pixel]||pixel==='C')?<i key={y*8+x} style={{left:x*12.5+'%',top:y*12.5+'%',background:ink[pixel]??color}}/>:null))}</span>
}
export default function Play({cloud,backdrop=false,returnToWelcome,logout,suggestedName}:{cloud?:Cloud;backdrop?:boolean;returnToWelcome?:()=>void;logout?:()=>Promise<void>;suggestedName?:string}){
 const started=useRef(false),checkpoint=useRef<string>(''),checkpointBusy=useRef<Promise<unknown>|null>(null),lastMotion=useRef(0),settled=useRef(true)
 const timeBase=useRef(cloud?cloud.initial.serverTime-cloud.enteredAt:0)
 const now=()=>cloud?timeBase.current+performance.now():Date.now()
 const outfit=useRef(cloud?.initial.appearance.outfit??0)
 const [profileName,setProfileName]=useState(cloud?.initial.username??'Farmer')
 const nameRef=useRef(profileName), peers=useRef<ReadonlyMap<string,Peer>>(new Map()), sharedGarden=useRef(0)
 const liveRoom=useRef<string|null>(null)
 const [presenceCount,setPresenceCount]=useState<number|null>(null)
 const [directory,setDirectory]=useState<KingdomDirectory|null>(null),[linkStatus,setLinkStatus]=useState<LinkStatus>('Offline')
 const [kingdomBusy,setKingdomBusy]=useState(false),[kingdomError,setKingdomError]=useState('')
 const network=useRef<ReturnType<typeof connectKingdom>|null>(null), directoryVersion=useRef(0), kingdomPending=useRef(false)
 const [specialty,setSpecialty]=useState<ProfessionProgress|null>(null),[professionError,setProfessionError]=useState(''),[professionBusy,setProfessionBusy]=useState(false)
 const professionRequest=useRef(0)
 const travelState=useRef<Journey>(newJourney()),travelBusy=useRef(false),gatheredAt=useRef(0)
 const [expedition,setExpedition]=useState(travelState.current),[journeyBusy,setJourneyBusy]=useState(false),[journeyError,setJourneyError]=useState('')
 const [atlasZoom,setAtlasZoom]=useState(1)
 const [socialView,setSocialView]=useState<SocialView|null>(null),[socialBusy,setSocialBusy]=useState(false),[socialNotice,setSocialNotice]=useState('')
 const [developmentState,setDevelopmentState]=useState<Development|null>(null),[developmentBusy,setDevelopmentBusy]=useState(false)
 const [bakeryBusy,setBakeryBusy]=useState(false)
 const developmentLevel=useRef(0)
 const [moderationView,setModerationView]=useState<ModerationView|null>(null),[moderationBusy,setModerationBusy]=useState(false),[moderationError,setModerationError]=useState('')
 const socialPending=useRef(false),socialRequest=useRef(0),hiddenPeers=useRef(new Set<string>())
 const [sync,setSync]=useState('Progress saved')
 const [canImport,setCanImport]=useState(false)
 const [accountBusy,setAccountBusy]=useState(false)
 const host=useRef<HTMLDivElement>(null),game=useRef<{destroy:()=>void;actions:()=>GameActions|undefined}|null>(null)
 const controls=useRef<Controls>({x:0,y:0,paused:backdrop||!!cloud?.needsProfile,tool:0})
 const farm=useRef<Farm>(cloud?.initial.farm??fresh()),chosen=useRef(0),walked=useRef(false),audio=useRef<AudioContext|null>(null),sound=useRef(true)
 const [snapshot,setSnapshot]=useState(farm.current),[tool,setTool]=useState(0),[seed,setSeed]=useState(0),[panel,setPanel]=useState(cloud?.needsProfile?'Create character':''),[hint,setHint]=useState(''),[toast,setToast]=useState(''),[loaded,setLoaded]=useState(false),[muted,setMuted]=useState(false),[saveOk,setSaveOk]=useState(true),[position,setPosition]=useState<Checkpoint>(spawn),[townMap,setTownMap]=useState(''),[journal,setJournal]=useState(true)
 const timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined)
 function announce(message:string){setToast(message);clearTimeout(timer.current);timer.current=setTimeout(()=>setToast(''),3000)}
 function save(){try{localStorage.setItem(key,JSON.stringify(farm.current));setSaveOk(true)}catch{setSaveOk(false)}setSnapshot({...farm.current})}
 async function refreshProfession(operation:'read'|'choose'|'keep'='read',choice:Profession|null=null){
  if(!cloud)return
  const request=++professionRequest.current
  if(operation==='choose'){setProfessionBusy(true);setProfessionError('')}
  try{
   const data=await profession(operation,choice)
   if(started.current&&request===professionRequest.current)setSpecialty(data)
  }catch(e){if(started.current&&request===professionRequest.current)setProfessionError(e instanceof Error?e.message:'Profession could not load.')}
  finally{if(operation==='choose'&&started.current)setProfessionBusy(false)}
 }
 async function remote(operation:Parameters<Cloud['run']>[0],args?:Parameters<Cloud['run']>[1]){
  if(!cloud)return false
  setSync('Saving…')
  try{
   const result=await cloud.run(operation,args)
   if(!started.current)return false
   timeBase.current=result.serverTime-performance.now()
   Object.assign(farm.current,result.farm)
   outfit.current=result.appearance.outfit??0
   walked.current=result.farm.steps>0
   setProfileName(result.username);nameRef.current=result.username
   setSnapshot({...farm.current})
   if(result.revision>0)setCanImport(false)
   if(result.message)announce(result.message)
   setSync('Progress saved')
   if(operation==='work'||operation==='buy'||operation==='sell')void refreshProfession()
   return true
  }catch{
   if(started.current){setSync('Connection lost');announce('Cloud update could not be confirmed. Reconnect to sync your farm.')}
   return false
  }
 }
 async function syncSocial(operation:SocialOp='list',args:SocialArgs={}){
  if(!cloud||socialPending.current)return
  const request=++socialRequest.current
  if(operation!=='list')socialPending.current=true
  if(operation!=='list'){setSocialBusy(true);setSocialNotice('')}
  try{
   const view=await social(operation,args)
   if(!started.current||request!==socialRequest.current)return
   hiddenPeers.current=new Set(view.hidden)
   setSocialView(view)
   if(operation==='report')setSocialNotice('Report saved.')
   if(operation==='greet')setSocialNotice('Greeting sent.')
  }catch(e){if(operation!=='list')setSocialNotice(e instanceof Error?e.message:'Interaction failed.')}
  finally{if(operation!=='list'){socialPending.current=false;if(started.current)setSocialBusy(false)}}
 }
 async function syncDevelopment(operation:'read'|'build'='read'){
  if(!cloud){developmentLevel.current=0;setDevelopmentState(null);return}
  setDevelopmentBusy(true)
  try{const data=await developmentApi(operation);developmentLevel.current=data.level;setDevelopmentState(data);if(operation==='build'){announce(data.message);network.current?.announceGarden();await remote('load');void refreshProfession()}}
  catch(e){setKingdomError(e instanceof Error?e.message:'Community plans could not load.')}
  finally{setDevelopmentBusy(false)}
 }
 async function syncModeration(operation:ModerationOp='list',args:{id?:number;status?:string;note?:string}={}){
  setModerationBusy(true);setModerationError('')
  try{setModerationView(await moderationApi(operation,args))}
  catch(e){setModerationError(e instanceof Error?e.message:'Moderator request failed.')}
  finally{setModerationBusy(false)}
 }
 async function bakeryOrder(item:BakedGood){
  if(bakeryBusy)return
  setBakeryBusy(true)
  try{
   if(cloud){const result=await buyBakedGood(item);Object.assign(farm.current,result.farm);timeBase.current=result.serverTime-performance.now();setSnapshot({...farm.current});setSync('Progress saved');if(result.message)announce(result.message)}
   else{const cost=item==='seed-roll'?12:20,restore=item==='seed-roll'?15:30
    if(farm.current.coins<cost)throw new Error('You need more coins.')
    if(home(farm.current).energy>=100)throw new Error('Your energy is already full.')
    farm.current.coins-=cost;home(farm.current).energy=Math.min(100,home(farm.current).energy+restore);save();announce((item==='seed-roll'?'Seeded oat roll':'Honey moon loaf')+' restored up to '+restore+' energy.')}
  }catch(e){announce(e instanceof Error?e.message:'The bakery could not complete that order.')}
  finally{setBakeryBusy(false)}
 }
 function publishJourney(state:Journey){
  travelState.current=state;setExpedition(state)
  if(!cloud)try{localStorage.setItem(key+'-v6-journey',JSON.stringify(state))}catch{}
 }
 function awardLocal(role:Profession,amount:number){
  if(!specialty||specialty.chosen!==role)return
  const updated={...specialty,xp:{...specialty.xp,[role]:(specialty.xp[role]??0)+amount}}
  setSpecialty(updated);try{localStorage.setItem(key+'-profession',JSON.stringify(updated))}catch{}
 }
 async function trail(operation:JourneyOp,args:JourneyArgs={}){
  if(travelBusy.current)return
  travelBusy.current=true;setJourneyBusy(true);setJourneyError('')
  try{
   if(cloud){
    const state=await journey(operation,args)
    if(!state)throw new Error('The journey service returned no progress.')
    publishJourney(state)
    if(cloud)void refreshProfession()
    if(state.message)announce(state.message)
    if(['upgrade','house','fish','adventure'].includes(operation))await remote('load')
   }else{
    const previous=travelState.current
    const next:Journey={...previous,visited:[...previous.visited],finds:[...previous.finds],dragon:previous.dragon?{...previous.dragon}:null}
    const region=regionById(args.region)?.id
    switch(operation){
     case 'flight':
      if(!dragonFlightAllowed(next,game.current?.actions()?.position(),String(args.region)))throw new Error('An adult dragon can fly outdoors to previously visited regions.')
      next.checkpoint=region?{...trailEntry,map:region}:null
      announce('Your dragon carried you to the trailhead.');break
     case 'scout':{
      if((next.dragon?.bond??0)<4||!regionById(game.current?.actions()?.position().map))throw new Error('Trail Sense requires 4 friendship and an outdoor region.')
      const timestamp=Date.now()
      if(timestamp-(next.scoutedAt??0)<45000||next.supplies>=24)throw new Error('Trail Sense is recovering or your ration pouch is full.')
      next.scoutedAt=timestamp;next.supplies++;announce('Your dragon found a ration.');break
     }
     case 'travel':
      if(region&&!next.visited.includes(region))next.visited.push(region)
      next.checkpoint=region?{...trailEntry,map:region}:null;break
     case 'return':next.checkpoint=null;break
     case 'gather':
      if(!region)throw new Error('Approach the landmark first.')
      if(Date.now()-gatheredAt.current<10000)throw new Error('More supplies will appear shortly.')
      gatheredAt.current=Date.now()
      if(!next.finds.includes(region))next.finds.push(region)
      next.supplies=Math.min(24,next.supplies+1);awardLocal('Explorer',5);announce('Discovery recorded. One ration gathered.');break
     case 'hatch':{
      const kind=Number(args.kind),name=String(args.name??'').trim()
      if(next.dragon||!next.finds.includes('dragonreach')||!Number.isInteger(kind)||kind<0||kind>6||name.length<2||name.length>24)throw new Error('Choose a valid species and a name of 2–24 characters.')
      next.dragon={kind,name,bond:0};awardLocal('Dragon Keeper',10);announce(name+' hatched!');break
     }
     case 'house':{
      const level=next.houseLevel??1,cost=level*125
      if(game.current?.actions()?.position().map!=='house')throw new Error('Go inside your cottage to use the house plans.')
      if(level>=5||farm.current.coins<cost)throw new Error('You need more coins for the next house plan.')
      farm.current.coins-=cost;next.houseLevel=level+1;save();announce('Your house has been upgraded.');break
     }
     case 'furnish':{
      if(game.current?.actions()?.position().map!=='house')throw new Error('Choose furnishings inside your cottage.')
      const item=String(args.item??''),furniture=furnitureCatalog.find(entry=>entry.id===item)
      if(!furniture||furniture.unlock>(next.houseLevel??1))throw new Error('Upgrade your cottage to unlock that furnishing.')
      const items=new Set(next.furniture??[]);if(items.has(item))items.delete(item);else items.add(item)
      next.furniture=[...items];announce(items.has(item)?'Furnishing placed.':'Furnishing stored.');break
     }
     case 'upgrade':{
      const tier=next.tier??0,cost=30+tier*25
      if(tier>=8||farm.current.coins<cost||next.supplies<tier)throw new Error('You need more coins or trail rations.')
      farm.current.coins-=cost;next.supplies-=tier;next.tier=tier+1;save()
      awardLocal('Blacksmith',12);announce('The blacksmith equipped your new blade.');break
     }
     case 'feed':
      if(!next.dragon||!next.supplies||next.dragon.bond>=12)throw new Error('A hungry dragon and a ration are required.')
      next.supplies--;next.dragon.bond++;awardLocal('Dragon Keeper',4);announce('Friendship increased.');break
     case 'mine':case 'chop':case 'fish':case 'cast':case 'adventure':case 'sanctuary':{
      const point=game.current?.actions()?.position(),regionHere=regionById(point?.map)
      if(!regionHere||!next.visited.includes(regionHere.id))throw new Error('Reach a discovered regional site first.')
      const nearSite=operation==='fish'?regionHere.id==='coral'&&Math.hypot((point?.x??0)-trailEntry.x,(point?.y??0)-trailEntry.y)<55:Math.hypot((point?.x??0)-trailGate.x,(point?.y??0)-trailGate.y)>45&&Math.hypot((point?.x??0)-640,(point?.y??0)-540)<60
      if(!nearSite)throw new Error(operation==='fish'?'Cast from the Coral Islands fishing pier.':'Approach the regional landmark first.')
      const cooldowns=next.cooldowns??{},at=Date.now();if(at-(cooldowns[operation]??0)<12000)throw new Error('That skill is recovering.')
      next.cooldowns={...cooldowns,[operation]:at}
      const chosen=specialty?.chosen
      const earn=(role:Profession,amount:number)=>{if(chosen===role)next.roleXP={...next.roleXP,[role]:(next.roleXP?.[role]??0)+amount}}
      if(operation==='mine'){if((next.ore??0)>=99)throw new Error('Your ore pouch is full.');next.ore=(next.ore??0)+1;earn('Miner',8);awardLocal('Miner',8);announce('You mined a regional ore.')}
      if(operation==='chop'){if((next.lumber??0)>=99)throw new Error('Your lumber stack is full.');next.lumber=(next.lumber??0)+1;earn('Lumberjack',8);awardLocal('Lumberjack',8);announce('You gathered sturdy lumber.')}
      if(operation==='fish'){if((next.fish??0)>=99)throw new Error('Your fish basket is full.');next.fish=(next.fish??0)+1;farm.current.coins+=8;save();earn('Fisherman',8);awardLocal('Fisherman',8);announce('A river fish joins your basket. +8 coins.')}
      if(operation==='cast'){if(!next.supplies)throw new Error('Bring a ration to focus your spell.');if((next.magic??0)>=99)throw new Error('Your arcane pouch is full.');next.supplies--;next.magic=(next.magic??0)+1;earn('Mage',8);awardLocal('Mage',8);announce('A quiet spell revealed an arcane mote.')}
      if(operation==='adventure'){if(!next.supplies)throw new Error('Bring a ration before setting out.');next.supplies--;next.adventures=(next.adventures??0)+1;farm.current.coins+=15;save();earn('Knight',12);awardLocal('Knight',12);announce('The trail is safe again. You found 15 coins.')}
      if(operation==='sanctuary'){if(!next.dragon||next.supplies<2)throw new Error('Bring your dragon and two rations to the sanctuary.');if(next.dragon.bond>=12)throw new Error('Your dragon is already fully bonded.');next.supplies-=2;next.dragon.bond++;next.roleXP={...next.roleXP,'Dragon Keeper':(next.roleXP?.['Dragon Keeper']??0)+(chosen==='Dragon Keeper'?8:0)};awardLocal('Dragon Keeper',8);announce('Your dragon rested at the sanctuary.')}
      break
     }
    }
    publishJourney(next)
   }
   if(operation==='travel'||operation==='return'||operation==='flight'){
    menu('');const region=regionById(args.region);game.current?.actions()?.go(region?.id??'village',operation==='flight')
   }
  }catch(e){setJourneyError(e instanceof Error?e.message:'Journey could not be saved.')}
  finally{travelBusy.current=false;setJourneyBusy(false)}
 }
 function travelAllowed(){
  const point=game.current?.actions()?.position()
  if(!point)return false
  const target=regionById(point.map)?trailGate:gate
  return (!point.map||point.map==='village'||!!regionById(point.map))&&Math.hypot(point.x-target.x,point.y-target.y)<98
 }
 async function savePosition(){
  const point=game.current?.actions()?.position()
  if(!point||backdrop)return
  if(!cloud){try{localStorage.setItem(key+'-checkpoint',JSON.stringify(point))}catch{};return}
  if(regionById(point.map)){
   const marker=point.map+':'+Math.round(point.x)+','+Math.round(point.y)
   if(checkpoint.current===marker)return
   if(checkpointBusy.current)await checkpointBusy.current
   const pending=journey('position',{region:point.map!,x:point.x,y:point.y})
   checkpointBusy.current=pending.catch(()=>{})
   try{await pending;checkpoint.current=marker}catch{if(started.current)setSync('Connection lost')}
   finally{checkpointBusy.current=null}
   return
  }
  const saved=point.map==='castle'?{x:keep.x,y:keep.y+10,map:'village'}:point
  if(checkpointBusy.current)await checkpointBusy.current
  const marker=point.map+':'+Math.round(point.x)+','+Math.round(point.y)
  if(checkpoint.current===marker)return
  const request=cloud.run('position',saved)
  checkpointBusy.current=request.catch(()=>{})
  try{
   await request
   checkpoint.current=marker
  }catch{if(started.current)setSync('Connection lost')}
  finally{checkpointBusy.current=null}
 }
 async function signOut(){
  if(!logout||accountBusy)return
  setAccountBusy(true)
  try{await savePosition();await logout()}
  catch{announce('Unable to sign out. Try again.')}
  finally{if(started.current)setAccountBusy(false)}
 }
 async function updateProfile(event:React.FormEvent<HTMLFormElement>){
  event.preventDefault()
  if(accountBusy)return
  const data=new FormData(event.currentTarget)
  setAccountBusy(true)
  if(await remote('profile',{username:String(data.get('username')),appearance:Number(data.get('appearance'))}))menu('')
  setAccountBusy(false)
 }
 function importLayout(){
  if(!canImport)return
  try{
   const local=JSON.parse(localStorage.getItem(key)||'null')
   if(local?.plots?.length===48)void remote('import_layout',{soil:local.plots.map((p:{soil?:boolean})=>p?.soil===true)})
  }catch{announce('The guest layout could not be read.')}
 }
 function chime(frequency=520){
  if(!sound.current)return
  try{
   const ctx=audio.current??=new AudioContext()
   if(ctx.state==='suspended')void ctx.resume().catch(()=>{})
   const oscillator=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime
   oscillator.type='sine';oscillator.frequency.setValueAtTime(frequency,t);oscillator.frequency.exponentialRampToValueAtTime(frequency*1.35,t+.1)
   gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.07,t+.02);gain.gain.exponentialRampToValueAtTime(.0001,t+.16)
   oscillator.connect(gain);gain.connect(ctx.destination);oscillator.start();oscillator.stop(t+.17)
  }catch{}
 }
 function pick(n:number){controls.current.tool=n;setTool(n);chime(330)}
 function houseAction(action:Parameters<typeof homeAction>[1],args:Parameters<typeof homeAction>[2]={}){
  if(cloud){void remote('home',{action,...(args.item!==undefined?{item:args.item}:{}),...(args.id?{id:args.id,amount:args.amount??1,deposit:args.deposit?'yes':'no'}:{})});chime(490);return}
  announce(homeAction(farm.current,action,args));save();chime(490)
 }
 function updateDirectory(data:KingdomDirectory){
  liveRoom.current=data.active?.id??null
  sharedGarden.current=data.active?.garden??0
  setDirectory(data)
  if(data.active)void syncDevelopment('read')
  else{developmentLevel.current=0;setDevelopmentState(null)}
 }
 async function roomAction(action:Action,args:KingdomArgs={}){
  if(kingdomPending.current)return
  kingdomPending.current=true;setKingdomBusy(true);setKingdomError('')
  const version=++directoryVersion.current
  try{
   const data=await kingdom(action,args)
   if(started.current&&directoryVersion.current===version)updateDirectory(data)
   if(action==='garden'){network.current?.announceGarden();void refreshProfession()}
  }catch(e){if(started.current)setKingdomError(e instanceof Error?e.message:'Kingdom request failed.')}
  finally{kingdomPending.current=false;if(started.current)setKingdomBusy(false)}
 }
 function menu(name:string){
  if(name==='Bed'){houseAction('rest');return}
  if(name==='Cupboard')name='Kitchen'
  if(['World atlas','Dragon companion','Dragon sanctuary','Regional landmark','Coral fishing pier'].includes(name)){setJourneyError('');if(name==='Dragon sanctuary'||name==='Regional landmark'||name==='Coral fishing pier')void savePosition()}
  if(name==='Professions')void refreshProfession()
  if(name==='Kingdom safety'){setSocialNotice('');void syncSocial()}
  if(name==='Kingdoms')void roomAction('list')
  if(name==='Map'){setTownMap(game.current?.actions()?.map()||'');setPosition(game.current?.actions()?.position()||spawn)}
  game.current?.actions()?.clearInput()
  controls.current.paused=!!name;controls.current.x=0;controls.current.y=0;setPanel(name)
 }
 useEffect(()=>{
  let disposed=false
  let guestPosition:Checkpoint|undefined
  started.current=true
  walked.current=farm.current.steps>0
  try{
   const data=localStorage.getItem(key)
   if(data&&cloud&&cloud.initial.revision===0)setCanImport(true)
   if(data&&!cloud&&!backdrop){const stored=JSON.parse(data);if(stored?.plots?.length===48&&stored?.seeds?.length===8&&stored?.produce?.length===8&&stored?.actions?.length===7){Object.assign(farm.current,stored);walked.current=stored.steps>0;setSnapshot({...farm.current})}}
   if(!cloud&&!backdrop){
    const role=JSON.parse(localStorage.getItem(key+'-profession')||'null')
    if(role&&typeof role.chosen==='string'&&role.xp)setSpecialty(role)
    else setSpecialty({chosen:'Farmer',xp:Object.fromEntries(Object.keys(professions).map(name=>[name,0])) as Record<Profession,number>})
    const point=JSON.parse(localStorage.getItem(key+'-checkpoint')||'null')
    if(point&&Number.isFinite(point.x)&&Number.isFinite(point.y))guestPosition=point
    const past=JSON.parse(localStorage.getItem(key+'-v6-journey')||'null')
    if(past&&Array.isArray(past.visited)&&Array.isArray(past.finds)&&Number.isInteger(past.supplies))publishJourney(past)
    const saved=Number(localStorage.getItem(key+'-outfit')??0)
    if(Number.isInteger(saved)&&saved>=0&&saved<=3)outfit.current=saved
   }
   sound.current=localStorage.getItem(key+'-sound')!=='off';setMuted(!sound.current)
  }catch{setSaveOk(false)}
  Promise.all([import('../game/engine'),cloud?journey('read').catch(()=>null):null]).then(([{launch},progress])=>{
   if(disposed)return
   if(progress)publishJourney(progress)
   if(disposed||!host.current)return
   game.current=launch(host.current,{
    farm:farm.current,controls:controls.current,now,appearance:()=>outfit.current,dragon:()=>travelState.current.dragon,blade:()=>travelState.current.tier??0,houseLevel:()=>travelState.current.houseLevel??1,houseFurniture:()=>travelState.current.furniture??[],peers:()=>peers.current,hidden:(player)=>hiddenPeers.current.has(player),villageGarden:()=>sharedGarden.current,villageDevelopment:()=>developmentLevel.current,start:progress?.checkpoint??cloud?.initial.position??guestPosition,ambient:backdrop,travel:()=>{const point=game.current?.actions()?.position();void savePosition().then(()=>{if(point?.map==='castle'&&cloud)void refreshProfession('keep')});chime(420);if(point)setPosition(point)},
    apply:(i,t)=>{if(cloud){if(i<0){announce('Use tools inside the garden.');return}void remote('work',{tile:i,tool:t,seed:chosen.current}).then(ok=>{if(ok)chime(430)});return}const actions=[...farm.current.actions],result=work(farm.current,i,t,chosen.current,Date.now());if(farm.current.actions.some((count,index)=>count>actions[index]))awardLocal('Farmer',5);save();announce(result);chime(result.endsWith('!')?730:430)},
    interact:menu,context:setHint,
    moved:()=>{lastMotion.current=performance.now();settled.current=false;if(!walked.current){walked.current=true;if(cloud)void remote('walk');else{farm.current.steps=1;save()}}},
   })
   setLoaded(true)
  }).catch(()=>announce('The game could not start. Refresh to try again.'))
  const tick=setInterval(()=>{const p=game.current?.actions()?.position();if(p)setPosition(p)},1000)
  if(cloud)void refreshProfession()
  const checkpointTimer=!backdrop?setInterval(()=>{if(!settled.current&&performance.now()-lastMotion.current>450){settled.current=true;void savePosition()}},500):undefined
  const runningTimer=!backdrop?setInterval(()=>void savePosition(),7000):undefined
  const online=()=>{if(cloud)void remote('load')}
  const offline=()=>{if(cloud)setSync('Connection lost')}
  const visibility=()=>{if(document.visibilityState==='hidden')void savePosition()}
  const pageHide=()=>void savePosition()
  window.addEventListener('online',online)
  window.addEventListener('offline',offline)
  window.addEventListener('pagehide',pageHide)
  document.addEventListener('visibilitychange',visibility)
  return()=>{disposed=true;started.current=false;game.current?.destroy();game.current=null;if(audio.current){void audio.current.close().catch(()=>{});audio.current=null;}clearInterval(tick);clearInterval(checkpointTimer);clearInterval(runningTimer);clearTimeout(timer.current);window.removeEventListener('online',online);window.removeEventListener('offline',offline);window.removeEventListener('pagehide',pageHide);document.removeEventListener('visibilitychange',visibility)}
 },[])
 useEffect(()=>{
  if(!cloud)return
  let disposed=false
  const refresh=()=>{
   if(kingdomPending.current)return
   const version=directoryVersion.current
   void kingdom('list').then(data=>{if(!disposed&&version===directoryVersion.current&&!kingdomPending.current)updateDirectory(data)}).catch(()=>{})
  }
  refresh()
  void syncSocial()
  const timer=setInterval(()=>{refresh();void syncSocial()},10000)
  return()=>{disposed=true;clearInterval(timer)}
 },[cloud])
 const activeKingdom=directory?.active?.id,topic=directory?.active?.topic, player=directory?.player
 useEffect(()=>{
  if(!activeKingdom||!topic||!player){setLinkStatus('Offline');return}
  const connection=connectKingdom(activeKingdom,topic,player,{
   avatar:()=>{const avatar=game.current?.actions()?.avatar();const dragon=travelState.current.dragon;return avatar?{...avatar,name:nameRef.current,...(dragon?{dragon:{kind:dragon.kind,stage:dragonStage(dragon.bond)}}:{})}:undefined},
   update:data=>{peers.current=data},
   status:setLinkStatus,presence:setPresenceCount,
   state:data=>{if(!kingdomPending.current&&data.active?.id===activeKingdom&&liveRoom.current===activeKingdom)updateDirectory(data)},
   membershipLost:()=>{peers.current=new Map();void roomAction('list')},
  })
  network.current=connection
  return()=>{network.current=null;connection.close()}
 },[activeKingdom,topic,player])
 useEffect(()=>{
  function keyboard(event:KeyboardEvent){
   if(backdrop||panel==='Create character'||event.repeat||ignoreGameplayKey(event))return
   const k=event.key.toLowerCase()
   if(k==='escape'){menu(panel?'':'Settings');return}
   if(k==='i'){menu(panel==='Satchel'?'':'Satchel');return}
   if(k==='j'){menu(panel==='World atlas'?'':'World atlas');return}
   if(k==='m'){const isRegion=!!regionById(game.current?.actions()?.position().map);const map=isRegion?'World atlas':'Map';menu(panel===map?'':map);return}
   if(panel)return
   if(k==='e')game.current?.actions()?.interact()
   if(k===' ' && (event.target as HTMLElement)?.tagName!=='BUTTON'){event.preventDefault();game.current?.actions()?.use()}
   if('1234'.includes(k)&&k.length===1)pick(Number(k)-1)
  }
  window.addEventListener('keydown',keyboard)
  return()=>window.removeEventListener('keydown',keyboard)
 },[panel])
 function sell(i:number,buy:boolean){if(cloud){void remote(buy?'buy':'sell',{item:i}).then(ok=>{if(ok)chime(550)});return}const result=trade(farm.current,i,buy);if(result.endsWith('purchased.')||result.endsWith('sold.'))awardLocal('Merchant',8);announce(result);save();chime(buy?550:660)}
 function choose(i:number){chosen.current=i;setSeed(i);pick(1);menu('')}
 function joystick(e:React.PointerEvent<HTMLDivElement>){
  const r=e.currentTarget.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/(r.width/2),y=(e.clientY-r.top-r.height/2)/(r.height/2)
  controls.current.x=Math.abs(x)>.16?x:0;controls.current.y=Math.abs(y)>.16?y:0
 }
 const step=[snapshot.steps,...snapshot.actions.slice(0,6)].findIndex(n=>n===0)
 const total=snapshot.produce.reduce((a,b)=>a+b,0),minutes=gameMinute(now())
 const time=String(Math.floor(minutes/60)%24).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0')
 const region=regionById(position.map)
 const shop=panel==='shop',storage=panel==='Storage chest',energy=home(snapshot).energy
 return <main className="screen">
  <div className="world" ref={host} aria-label="Interactive Bloomhaven village"/>
  <div className="vignette"/>
  {!loaded&&<div className="loading">{toast||'Preparing the village…'}</div>}
  {!backdrop&&<><header className="top">
   <div className="brand frame"><span className="badge"><Icon n={5} size={34}/></span><div><h1>Bloomhaven</h1><span className="subtitle">V6.2 · {region?.name?.toUpperCase()??(position.map==='castle'?'TALA KEEP':position.map==='house'?'TALA COTTAGE':'MALAYA VALLEY')}</span></div></div>
   <div className="status frame"><span><Icon n={7} size={23}/><strong>{time}</strong></span><span><Icon n={4} size={23}/><strong>{snapshot.coins}</strong></span><span className="energyMeter"><meter aria-label="Energy" value={energy} max={100}/><small>{energy}</small></span><button className="bare" onClick={()=>menu('Settings')} aria-label="Settings"><Icon n={8} size={23}/></button></div>
  </header>
  {(!position.map||position.map==='village')&&<aside className="journal frame">
   <button className="journalTitle" onClick={()=>setJournal(!journal)} aria-expanded={journal}><Icon n={6} size={21}/> Field journal <span>{journal?'−':'+'}</span></button>
   {journal&&<div className="journalBody"><small>{step<0?'FARMING BASICS COMPLETE':'FIRST ROOTS'}</small><h2>{step<0?'Make it yours':goals[step]}</h2><p>{step<0?'Try a new crop, or follow the river across the bridge.':help[step]}</p></div>}
  </aside>}
  <div className="bottom">
   <div className="feedback" role="status">{toast||hint}</div>
   <div className="hotbar frame" aria-label="Tools">
    {names.map((name,i)=><button key={name} aria-pressed={tool===i} className={tool===i?'selected':''} onClick={()=>pick(i)}><kbd>{i+1}</kbd><Icon n={i}/><span>{name}</span>{i===1&&<b>{snapshot.seeds[seed]}</b>}</button>)}
   </div>
   <div className="subtext">{tool===1?crops[seed].name+' seeds':cloud?profileName+(specialty?' · '+(specialty.xp[specialty.chosen]>=30?professions[specialty.chosen].title:specialty.chosen)+' '+professionLevel(specialty.xp[specialty.chosen]):''):'TALA FARM'} <span>·</span> <span role="status">{cloud?sync:saveOk?'Local save':'Saving unavailable'}</span></div>
  </div>
  <nav className="shortcuts frame" aria-label="Game menus"><button onClick={()=>menu('World atlas')}>Atlas <kbd>J</kbd></button>{expedition.dragon&&<button onClick={()=>menu('Dragon companion')}>Dragon</button>}{cloud&&<button onClick={()=>menu('Kingdoms')}>{directory?.active?directory.active.name+' · '+(presenceCount??directory.active.online):'Kingdoms'}</button>}<button onClick={()=>menu('Satchel')}><Icon n={3} size={21}/> Satchel <kbd>I</kbd></button><button onClick={()=>menu('Map')}><Icon n={6} size={21}/> Map <kbd>M</kbd></button></nav>
  <div className="touch">
   <div className="stick" aria-label="Movement joystick" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);joystick(e)}} onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))joystick(e)}} onLostPointerCapture={()=>{controls.current.x=0;controls.current.y=0}}><i/></div>
   <div className="touchActions"><button onClick={()=>game.current?.actions()?.interact()}>Interact</button><button onClick={()=>game.current?.actions()?.use()}>Use</button></div>
  </div>
  {!!panel&&<div className="curtain" onClick={()=>{if(panel!=='Create character')menu('')}}>
   <section className={storage||panel==='Satchel'?'frame dialog wideDialog':'frame dialog'} role="dialog" aria-modal="true" aria-label={shop?'Lina’s Seed Stall':panel} onClick={e=>e.stopPropagation()}>
    <div className="dialogHead"><h2>{shop?'Lina’s Seed Stall':panel==='sign'?'Malaya River':panel}</h2>{panel!=='Create character'&&<button className="close" aria-label="Close" onClick={()=>menu('')}>×</button>}</div>
    {shop&&<p>“Good soil and a little patience. What are we growing today?”</p>}
    {panel==='Hearth Bakery'&&<><p>Fresh oat rolls and moon honey loaves, warm from the stone oven.</p><p>Energy · {energy}/100</p><div className="inventory"><div className="item"><Icon n={10}/><div><strong>Seeded oat roll</strong><small>12 coins · Restores up to 15 energy</small></div><button disabled={bakeryBusy||snapshot.coins<12||energy>=100} onClick={()=>void bakeryOrder('seed-roll')}>Buy 12</button></div><div className="item"><Icon n={10} color="#e3bd69"/><div><strong>Moon honey loaf</strong><small>20 coins · Restores up to 30 energy</small></div><button disabled={bakeryBusy||snapshot.coins<20||energy>=100} onClick={()=>void bakeryOrder('honey-loaf')}>Buy 20</button></div></div></>}
    {panel==='Satchel'&&<p>{total} harvested · Choose a seed to equip it.</p>}
    {shop&&<div className="inventory">{crops.map((crop,i)=><div className="item" key={crop.name}>
     <Icon n={9} size={24} color={crop.color}/><div><strong>{crop.name}</strong><small>{snapshot.seeds[i]} seeds · {snapshot.produce[i]} produce</small></div>
     {<div className="trade"><button disabled={snapshot.coins<crop.buy} onClick={()=>sell(i,true)}>Buy {crop.buy}</button><button disabled={!snapshot.produce[i]} onClick={()=>sell(i,false)}>Sell {crop.sell}</button></div>}
    </div>)}</div>}
    {(storage||panel==='Satchel')&&<Backpack farm={snapshot} storage={storage} icon={(n,color)=><Icon n={n} color={color} size={26}/>} equip={i=>{if(i>=4)choose(i-4);else{pick(i);menu('')}}} eat={i=>houseAction('eat',{item:i})} transfer={(id,amount,deposit)=>houseAction('transfer',{id,amount,deposit})}/>}
    {['Kitchen','Dining table'].includes(panel)&&<div className="inventory">{recipes.map((r,i)=><div className="item" key={r.name}><Icon n={10} color={r.color}/><div><strong>{r.name}</strong><small>{r.ingredients.map(j=>crops[j].name).join(' · ')} · +{r.energy} energy</small></div>{panel==='Kitchen'?<button onClick={()=>houseAction('cook',{item:i})} disabled={r.ingredients.some(j=>snapshot.produce[j]===0)}>Cook</button>:<button onClick={()=>houseAction('eat',{item:i})} disabled={!home(snapshot).food[i]}>Eat · {home(snapshot).food[i]}</button>}</div>)}</div>}
    {['Kitchen','Dining table','Storage chest','Satchel'].includes(panel)&&toast&&<p role="status">{toast}</p>}
    {panel==='Wardrobe'&&<form className="accountForm" onSubmit={e=>{e.preventDefault();const appearance=Number(new FormData(e.currentTarget).get('appearance'));if(cloud)void remote('profile',{username:profileName,appearance}).then(ok=>{if(ok)menu('')});else{outfit.current=appearance;try{localStorage.setItem(key+'-outfit',String(appearance))}catch{};menu('')}}}><label>Outfit<select name="appearance" defaultValue={outfit.current}><option value={0}>River teal</option><option value={1}>Orchid rose</option><option value={2}>Indigo blue</option><option value={3}>Marigold gold</option></select></label><button>Wear outfit</button></form>}
    {panel==='Bookshelf'&&<p>The cottage journal records the harvest: water once, let crops ripen, and store spare seeds in the chest.</p>}
    {shop&&<p className="shopFooter" role="status">{toast||snapshot.coins+' coins'}</p>}
    {panel==='Map'&&<><div className="map">{townMap&&<img src={townMap} alt={position.map==='castle'?'Map of Tala Keep':position.map==='house'?'Map of the farmhouse':'Map of fields, cottages and the Malaya River'}/>}<i style={{left:position.x/(position.map==='castle'?castleRoom.w:position.map==='house'?room.w:W)*100+'%',top:position.y/(position.map==='castle'?castleRoom.h:position.map==='house'?room.h:H)*100+'%'}}/></div><p>The gold marker shows your position.</p></>}
    {panel==='World atlas'&&<>
     <div className="atlasControls"><p>Travel from the trail sign just south of Tala Farm, or from a regional travel stone.</p><button aria-label="Zoom out" onClick={()=>setAtlasZoom(n=>Math.max(1,n-.25))}>−</button><button aria-label="Zoom in" onClick={()=>setAtlasZoom(n=>Math.min(2,n+.25))}>+</button></div>
     <div className="atlasViewport"><div className="atlasChart" style={{width:(100*atlasZoom)+'%'}}>
      <button disabled={!travelAllowed()||!region||journeyBusy} onClick={()=>void trail('return')} className={!region?'here':''}>Bloomhaven Kingdom <small>{!region?'You are here':'Return to village'}</small></button>
      {regions.map(r=><button key={r.id} className={r.id===region?.id?'here':''} disabled={!travelAllowed()||r.id===region?.id||journeyBusy} onClick={()=>void trail('travel',{region:r.id})}><span style={{background:r.light}} className="atlasSeal"/>{r.name}<small>{r.id===region?.id?'You are here':expedition.visited.includes(r.id)?'Explored':r.feature}</small></button>)}
     </div></div>
    </>}
    {['Regional landmark','Dragon sanctuary'].includes(panel)&&region&&<>
     <p>{region.feature} · {region.reward}</p><p>Each regional landmark has a quiet dragon sanctuary. Discover it for one ration. Trail supplies: {expedition.supplies}.</p>
     <button disabled={journeyBusy} onClick={async()=>{await savePosition();await trail('gather',{region:region.id})}}>Gather ration</button>
     <h3>Regional skills</h3><p>Mine ore, gather timber, cast a spell, or take a peaceful supply adventure here. Skills recover after 12 seconds.</p>
     <div className="inventory"><button disabled={journeyBusy} onClick={()=>void trail('mine',{region:region.id})}>Mine ore · {expedition.ore??0}</button><button disabled={journeyBusy} onClick={()=>void trail('chop',{region:region.id})}>Gather timber · {expedition.lumber??0}</button><button disabled={journeyBusy||!expedition.supplies} onClick={()=>void trail('cast',{region:region.id})}>Cast field spell · {expedition.magic??0}</button><button disabled={journeyBusy||!expedition.supplies} onClick={()=>void trail('adventure',{region:region.id})}>Peaceful trail adventure · {expedition.adventures??0}</button></div>
     {expedition.dragon&&<button disabled={journeyBusy||expedition.supplies<2||expedition.dragon.bond>=12} onClick={()=>void trail('sanctuary',{region:region.id})}>Rest dragon at sanctuary · 2 rations</button>}
     {panel==='Dragon sanctuary'&&!expedition.dragon&&region.id==='dragonreach'&&<form className="accountForm" onSubmit={async e=>{e.preventDefault();const form=new FormData(e.currentTarget);await savePosition();await trail('hatch',{kind:Number(form.get('kind')),name:String(form.get('name'))})}}>
      <p>Gather a ration at the nest to discover your first egg, then choose a companion to hatch.</p>
      <label>Dragon egg<select name="kind">{species.map((name,i)=><option key={name} value={i}>{name} dragon</option>)}</select></label>
      <label>Dragon name<input name="name" minLength={2} maxLength={24} required/></label>
      <button disabled={!expedition.finds.includes('dragonreach')||journeyBusy}>Hatch egg</button>
     </form>}
      {!expedition.dragon&&region.id!=='dragonreach'&&<p>Follow the sanctuary trail to Dragon’s Reach to adopt an egg.</p>}
      {expedition.dragon&&<button onClick={()=>menu('Dragon companion')}>Manage dragon</button>}
    </>}
    {panel==='House plans'&&<>
     <p>Current home · {houseLevels[(expedition.houseLevel??1)-1]}</p>
     <ol>{houseLevels.map((name,i)=><li key={name}>{name}{i+1===(expedition.houseLevel??1)?' · Current':''}</li>)}</ol>
     {(expedition.houseLevel??1)<5&&<button disabled={journeyBusy||snapshot.coins<(expedition.houseLevel??1)*125} onClick={async()=>{await savePosition();await trail('house')}}>Upgrade · {(expedition.houseLevel??1)*125} coins</button>}
     <h3>Furnish your cottage</h3><p>Choose which unlocked pieces to display. Your arrangement is personal and saved with your journey.</p>
     {furnitureCatalog.map(item=><button key={item.id} disabled={journeyBusy||item.unlock>(expedition.houseLevel??1)} aria-pressed={(expedition.furniture??[]).includes(item.id)} onClick={()=>void trail('furnish',{item:item.id})}>{item.name} · {item.unlock>(expedition.houseLevel??1)?'Unlocks at level '+item.unlock:(expedition.furniture??[]).includes(item.id)?'Store':'Place'}</button>)}
     {(journeyError||toast)&&<p role="status">{journeyError||toast}</p>}
    </>}
    {panel==='Coral fishing pier'&&region?.id==='coral'&&<>
     <p>Cast from the safe tide pool. Each catch earns 8 coins and adds one fish to your expedition satchel.</p>
     <p>Fish · {expedition.fish??0}</p><button disabled={journeyBusy} onClick={async()=>{await savePosition();await trail('fish',{region:'coral'})}}>Cast fishing line</button>
     {(journeyError||toast)&&<p role="status">{journeyError||toast}</p>}
    </>}
    {panel==='Ironleaf Smithy'&&<>
     <p>The smithy outfits travelers with collectible fantasy blades. Equipped blades appear on your sprite.</p>
     <ol className="bladeShelf">{blades.map((blade,i)=><li key={blade.name}><i aria-hidden="true" style={{background:blade.color}}/>{blade.name} <small>Arcana {(i+1)*3} · {(expedition.tier??0)===i+1?'Equipped':(expedition.tier??0)>i+1?'Collected':'Locked'}</small></li>)}</ol>
     {(expedition.tier??0)<8&&<button disabled={journeyBusy} onClick={async()=>{await savePosition();await trail('upgrade')}}>Upgrade · {30+(expedition.tier??0)*25} coins, {expedition.tier??0} rations</button>}
     {(journeyError||toast)&&<p role="status">{journeyError||toast}</p>}
    </>}
    {panel==='Dragon companion'&&expedition.dragon&&<>
     <p>{expedition.dragon.name} · {species[expedition.dragon.kind]} dragon</p>
     <p>{['Hatchling','Young','Adult'][dragonStage(expedition.dragon.bond)]} · Friendship {expedition.dragon.bond}/12</p>
     <p>Trail rations: {expedition.supplies}</p>
     <div className="dragonAbilities">
      <p>Trail Sense · {expedition.dragon.bond>=4?'Unlocked':'Unlocks at friendship 4'}</p>
      {expedition.dragon.bond>=4&&region&&<button disabled={journeyBusy||expedition.supplies>=24} onClick={()=>void trail('scout')}>Scout for a ration</button>}
      <p>Dragon flight · {expedition.dragon.bond>=10?'Unlocked':'Unlocks at friendship 10'}</p>
      {expedition.dragon.bond>=10&&[ {id:'village',name:'Bloomhaven Kingdom'},...regions ].filter(place=>dragonFlightAllowed(expedition,game.current?.actions()?.position(),place.id)).map(place=><button key={place.id} disabled={journeyBusy} onClick={()=>void trail('flight',{region:place.id})}>Fly to {place.name}</button>)}
     </div>
     <button disabled={!expedition.supplies||journeyBusy||expedition.dragon.bond>=12} onClick={()=>void trail('feed')}>Feed dragon</button>
    </>}
    {['World atlas','Regional landmark','Dragon sanctuary','Dragon companion'].includes(panel)&&(journeyError||toast)&&<p role="status">{journeyError||toast}</p>}
    {panel==='Kingdom safety'&&cloud&&<><SocialPanel view={socialView} busy={socialBusy} act={(op,args)=>void syncSocial(op,args)} moderationView={moderationView} moderationBusy={moderationBusy} moderationError={moderationError} moderate={(op,args)=>void syncModeration(op,args)}/>{socialNotice&&<p role="status">{socialNotice}</p>}</>}
    {panel==='Kingdoms'&&cloud&&<><KingdomPanel directory={directory} status={linkStatus} presence={presenceCount} busy={kingdomBusy||developmentBusy} error={kingdomError} act={(action,args)=>void roomAction(action,args)} development={developmentState} coins={snapshot.coins} ore={expedition.ore??0} lumber={expedition.lumber??0} onDevelop={()=>void syncDevelopment('build')}/><button onClick={()=>menu('Kingdom safety')}>Kingdom safety and greetings</button></>}
    {panel==='Royal garden'&&<><p>{directory?.active?directory.active.name+' has planted '+(directory.active.garden??0)+' of the eight garden beds.':'Join a signed-in kingdom to help plant the shared garden.'}</p>
     {directory?.active&&<button disabled={kingdomBusy||directory.active.contributed||(directory.active.garden??0)>=8} onClick={()=>void roomAction('garden')}>{directory.active.contributed?'Already planted':'Plant a flower'}</button>}
     {kingdomError&&<p role="alert">{kingdomError}</p>}</>}
    {villagers.map(npc=>panel===npc.name?<p key={npc.name}>{npc.role}</p>:null)}
    {hallFixtures.map(feature=>panel===feature.name?<p key={feature.name}>{feature.name==='Royal library'?'The royal archives record the founding of Tala Commons.':feature.name==='Throne of Tala'?'The crest depicts the lanterns that guide travelers home.':'The hall is open to travelers and visiting farmers.'}</p>:null)}
    {panel==='Professions'&&<><p>{cloud?'Choose a profession. Progress is tied to verified cloud gameplay.':'Choose a profession for this browser. Guest profession progress stays on this device.'}</p><div className="inventory">
     {(Object.keys(professions) as Profession[]).map(role=>{
      const xp=specialty?.xp[role]??0
      return <div className="item" key={role}><div><strong>{role} · Level {professionLevel(xp)}</strong><small>{professions[role].task}</small><small>{xp} XP · {xp>=30?'Title earned: '+professions[role].title:'Title unlocks at 30 XP'}</small></div>
       <button disabled={professionBusy||specialty?.chosen===role} onClick={()=>{if(cloud)void refreshProfession('choose',role);else{const updated={chosen:role,xp:{...(specialty?.xp??{})} as Record<Profession,number>};setSpecialty(updated);try{localStorage.setItem(key+'-profession',JSON.stringify(updated))}catch{}}}}>{specialty?.chosen===role?'Selected':'Choose'}</button>
      </div>
     })}
     {professionError&&<p role="alert">{professionError}</p>}
    </div>{professionError&&<p role="alert">{professionError}</p>}</>}
    {panel==='Settings'&&<div className="settings"><button onClick={()=>{sound.current=muted;setMuted(!muted);try{localStorage.setItem(key+'-sound',muted?'on':'off')}catch{}}}>Sound effects {muted?'off':'on'}</button><button onClick={()=>menu('How to play')}>How to play</button>{cloud&&<button onClick={()=>menu('Account settings')}>Account settings</button>}<button onClick={()=>menu('Professions')}>Professions</button>{returnToWelcome&&<button onClick={returnToWelcome}>Title screen</button>}</div>}
    {cloud&&['Create character','Account settings'].includes(panel)&&<>
     <form className="accountForm" onSubmit={updateProfile}>
      <label>Username<input name="username" defaultValue={panel==='Create character'&&typeof suggestedName==='string'?suggestedName:profileName} minLength={2} maxLength={24} required/></label>
      <label>Outfit<select name="appearance" defaultValue={outfit.current}><option value={0}>River teal</option><option value={1}>Orchid rose</option><option value={2}>Indigo blue</option><option value={3}>Marigold gold</option></select></label>
      <button className="primary" disabled={accountBusy}>{panel==='Create character'?'Begin farming':'Save character'}</button>
     </form>
     {panel==='Account settings'&&canImport&&<><p>Import prepared soil once from the guest farm on this device. Guest coins, crops and items stay in the guest save.</p><button onClick={importLayout}>Import guest soil</button></>}
     <p role="status">{toast||sync}</p><button disabled={accountBusy} onClick={()=>void signOut()}>Sign out</button>
    </>}
    {panel==='How to play'&&<ul className="help"><li>Move with WASD, arrows, or the touch joystick.</li><li>Press 1–4 to equip a tool. Press Space or click a nearby plot to use it.</li><li>Hoe rough soil, plant seeds, then water once. Watered crops grow even when you leave.</li><li>Harvest ripe crops with the basket. Press E near Lina to buy and sell.</li><li>Press I for the satchel, M for the map, or Esc for settings.</li></ul>}
    {panel==='sign'&&<p>Malaya River. Cross the plank bridge to reach Silong Hall and the orchid grove.</p>}
    {!['shop','Hearth Bakery','Satchel','Map','Settings','How to play','sign','Create character','Account settings','Wardrobe','Kitchen','Dining table','Bookshelf','Storage chest','Kingdoms','Kingdom safety','Royal garden','Professions','World atlas','Regional landmark','Dragon sanctuary','Dragon companion','Coral fishing pier','Ironleaf Smithy','House plans',...villagers.map(v=>v.name),...hallFixtures.map(f=>f.name)].includes(panel)&&<p>{panel==='Tala Cottage'?'Your farmhouse overlooks the garden. Your crops and satchel save as you play.':'A quiet stop along the village trail.'}</p>}
   </section>
  </div>}</>}
 </main>
}
