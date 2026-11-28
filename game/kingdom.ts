import {castleRoom} from './medieval'
import {REGION_W,REGION_H,regionById,type RegionId} from './regions'
import {authClient} from './cloud'
import type {RealtimeChannel} from '@supabase/supabase-js'
export type Kingdom={id:string;name:string;description:string;public:boolean;owned:boolean;capacity:number;members:number;online:number;code?:string;topic?:string;garden?:number;contributed?:boolean}
export type KingdomDirectory={rooms:Kingdom[];active:Kingdom|null;player:string}
export type Action='list'|'create'|'join'|'leave'|'heartbeat'|'disconnect'|'garden'
export type KingdomArgs=Record<string,string>
export type Avatar={x:number;y:number;dir:number;moving:boolean;outfit:number;map:'village'|'house'|'castle'|RegionId;name:string;dragon?:{kind:number;stage:number}}
export type Peer=Avatar&{session:string;player:string;seen:number}
export type LinkStatus='Connecting'|'Connected'|'Reconnecting'|'Offline'
type Packet=Avatar&{session:string;player:string}
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
export function avatarPacket(input:unknown):input is Packet{
 if(!input||typeof input!=='object')return false
 const p=input as Partial<Packet>
 const limit=p.map==='castle'?[castleRoom.w,castleRoom.h]:regionById(p.map)?[REGION_W,REGION_H]:[896,640]
 return typeof p.session==='string'&&uuid.test(p.session)&&typeof p.player==='string'&&uuid.test(p.player)&&
  typeof p.name==='string'&&p.name.length<=24&&typeof p.moving==='boolean'&&(p.map==='village'||p.map==='house'||p.map==='castle'||!!regionById(p.map))&&(!p.dragon||(Number.isInteger(p.dragon.kind)&&p.dragon.kind>=0&&p.dragon.kind<7&&Number.isInteger(p.dragon.stage)&&p.dragon.stage>=0&&p.dragon.stage<=2))&&
  Number.isInteger(p.outfit)&&p.outfit!>=0&&p.outfit!<=3&&Number.isInteger(p.dir)&&p.dir!>=0&&p.dir!<=3&&
  Number.isFinite(p.x)&&p.x!>=0&&p.x!<=limit[0]&&Number.isFinite(p.y)&&p.y!>=0&&p.y!<=limit[1]
}
export async function kingdom(action:Action,args:KingdomArgs={}){
 const client=authClient()
 if(!client)throw new Error('Sign in to open kingdoms.')
 const {data,error}=await client.rpc('bloomhaven_kingdom',{operation:action,args})
 if(error)throw new Error(error.message)
 if(!data)throw new Error('The kingdom service returned no data.')
 return data
}
export function connectKingdom(id:string,topic:string,player:string,options:{
 avatar:()=>Avatar|undefined; update:(peers:ReadonlyMap<string,Peer>)=>void;
 presence:(count:number|null)=>void; status:(status:LinkStatus)=>void; state:(directory:KingdomDirectory)=>void; membershipLost:()=>void
}){
 const client=authClient()
 if(!client)throw new Error('Realtime requires a signed-in connection.')
 const session=crypto.randomUUID(),peers=new Map<string,Peer>()
 let closed=false,ready=false,heartbeatBusy=false,last='',lastSent=0,present=new Map<string,string>()
 const clear=()=>{peers.clear();present.clear();options.update(peers);options.presence(null)}
 const receive=(value:unknown)=>{
  if(!ready||!avatarPacket(value)||value.player===player||present.get(value.session)!==value.player)return
  peers.set(value.session,{...value,seen:performance.now()});options.update(peers)
 }
 let channel:RealtimeChannel
 async function beat(){
  if(closed||!ready||heartbeatBusy)return
  heartbeatBusy=true
  try {const data=await kingdom('heartbeat',{id,session});if(!closed)options.state(data)}
  catch(error){
   if(!closed&&error instanceof Error&&error.message.includes('membership changed'))options.membershipLost()
   else if(!closed)options.status('Reconnecting')
  }finally{heartbeatBusy=false}
 }
 const send=()=>{
  if(!ready||closed)return
  const now=performance.now(),avatar=options.avatar()
  if(!avatar)return
  const data={...avatar,x:Math.round(avatar.x),y:Math.round(avatar.y),session,player}
  const next=JSON.stringify(data)
  if(last===next&&now-lastSent<1800)return
  last=next;lastSent=now
  void channel.send({type:'broadcast',event:'move',payload:data}).catch(()=>{})
  for(const [key,peer] of peers)if(now-peer.seen>5500)peers.delete(key)
 }
 options.status('Connecting')
 channel=client.channel('kingdom:'+topic,{config:{private:true,broadcast:{self:false},presence:{key:session}}})
  .on('broadcast',{event:'move'},({payload})=>receive(payload))
  .on('broadcast',{event:'garden'},()=>{void beat()})
  .on('presence',{event:'sync'},()=>{
   const next=new Map<string,string>()
   for(const [key,entries] of Object.entries(channel.presenceState<{player?:string}>())){
    const identity=entries.at(-1)?.player
    if(uuid.test(key)&&identity&&uuid.test(identity))next.set(key,identity)
   }
   present=next;options.presence(new Set(next.values()).size)
   for(const key of peers.keys())if(!present.has(key))peers.delete(key)
   options.update(peers);last='';send()
  })
  .subscribe(status=>{
   if(closed)return
   if(status==='SUBSCRIBED'){
    ready=true;last='';options.status('Connected')
    void channel.track({player}).then(state=>{if(state!=='ok'&&!closed)options.status('Reconnecting')}).catch(()=>{})
    void beat();send()
   }else{ready=false;clear();options.status('Reconnecting')}
  })
 const moves=setInterval(send,110),lease=setInterval(()=>void beat(),12000)
 const offline=()=>{ready=false;clear();options.status('Offline')}
 const online=()=>{
  if(closed)return
  if(channel.state==='joined'){ready=true;options.status('Connected');last='';void beat()}
  else options.status('Reconnecting')
 }
 window.addEventListener('offline',offline);window.addEventListener('online',online)
 return {
  announceGarden(){if(ready)void channel.send({type:'broadcast',event:'garden',payload:{}}).catch(()=>{})},
  close(){
   if(closed)return
   closed=true;ready=false;clear();clearInterval(moves);clearInterval(lease)
   window.removeEventListener('offline',offline);window.removeEventListener('online',online)
   void client.removeChannel(channel).catch(()=>{})
   void kingdom('disconnect',{id,session}).catch(()=>{})
  },
 }
}
