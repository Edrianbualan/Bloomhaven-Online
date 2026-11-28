import * as Phaser from 'phaser'
import {bindMovement,editable} from './input'
import {blocked,box,buildings,bridges,farmer,garden,ground,H,lina,riverWidth,scenery,shore,sign,spawn,T,W} from './world'
import {crops,ready,type Farm} from './farm'
import {door,drawRoom,inside,room,roomBlocked,roomPlaces} from './house'
import {castleBlocked,castleEntry,castleExit,castleRoom,drawCastle,hallFixtures,keep,market,royalGarden} from './medieval'
import {routine,villageRoute,villagers} from './villagers'
import type {Avatar,Peer} from './kingdom'
export type Checkpoint={x:number;y:number;map?:'village'|'house'|'castle'}
export type Controls={x:number;y:number;paused:boolean;tool:number}
export type GameHooks={farm:Farm; now:()=>number; appearance:()=>number; start?:Checkpoint; peers:()=>ReadonlyMap<string,Peer>; villageGarden:()=>number; travel:()=>void; ambient?:boolean; controls:Controls; apply:(i:number,tool:number)=>void; interact:(place:string)=>void; moved:()=>void; context:(label:string)=>void}
export type GameActions={use:()=>void; interact:()=>void; position:()=>Checkpoint; map:()=>string; clearInput:()=>void; avatar:()=>Omit<Avatar,'name'>}
export function launch(parent:HTMLElement,hooks:GameHooks){
 let actions:GameActions|undefined
 const keyboard=hooks.ambient?undefined:bindMovement(()=>!hooks.controls.paused)
 class Village extends Phaser.Scene {
  px=hooks.start&&!blocked(hooks.start.x,hooks.start.y)?hooks.start.x:spawn.x;py=hooks.start&&!blocked(hooks.start.x,hooks.start.y)?hooks.start.y:spawn.y;dir=2;moving=false;walk=0;effect=0;tile=-1;pointed=-1;clock=-1;lastFrame='';lastPrompt='';destination?:{x:number;y:number}
  inHouse=false;inCastle=false;castleView!:Phaser.GameObjects.Image;castlePng=''
  gardenView!:Phaser.Textures.CanvasTexture;gardenCount=-1
  avatars=new Map<string,{sprite:Phaser.GameObjects.Image;label:Phaser.GameObjects.Text}>()
  villagers: {sprite:Phaser.GameObjects.Image;route:ReturnType<typeof villageRoute>;visible:boolean}[]=[]
  transitioning=false;restUntil=0;roomPng='';roomView!:Phaser.GameObjects.Image
  outdoors:Phaser.GameObjects.GameObject[]=[]
  hero!:Phaser.GameObjects.Image
  playerTexture!:Phaser.Textures.CanvasTexture
  plots!:Phaser.Textures.CanvasTexture
  marker!:Phaser.GameObjects.Graphics
  effects!:Phaser.GameObjects.Graphics
  npcs!:Phaser.GameObjects.Image
  mapPng=''
  texture(key:string,w:number,h:number){const result=this.textures.createCanvas(key,w,h)!;result.setFilter(Phaser.Textures.FilterMode.NEAREST);return result}
  create(){
   const bg=this.texture('terrain',W,H);ground(bg.context);bg.refresh()
   this.add.image(0,0,'terrain').setOrigin(0).setDepth(-100)
   const atlas=this.texture('scenery',1024,1024)
   const map=document.createElement('canvas');map.width=W;map.height=H
   const mapContext=map.getContext('2d')!;mapContext.drawImage(bg.canvas,0,0)
   scenery().forEach((item,i)=>{

    const page=Math.floor(i/80),j=i%80,ax=(j%8)*128,ay=Math.floor(j/8)*96
    const texture=page===0?atlas:(this.textures.exists('scenery'+page)?this.textures.get('scenery'+page) as Phaser.Textures.CanvasTexture:this.texture('scenery'+page,1024,1024))
    const ctx=texture.context
    ctx.save();ctx.beginPath();ctx.rect(ax,ay,128,96);ctx.clip()
    ctx.translate(ax+64-item.x,ay+92-item.y);item.draw(ctx);ctx.restore()
    texture.add('item'+i,0,ax,ay,128,96)
    this.add.image(item.x-64,item.y-92,texture.key,'item'+i).setOrigin(0).setDepth(item.y)
    item.draw(mapContext)
   })
   this.textures.getTextureKeys().filter(k=>k.startsWith('scenery')).forEach(k=>(this.textures.get(k) as Phaser.Textures.CanvasTexture).refresh())
   mapContext.fillStyle='#a47852';mapContext.fillRect(garden.x,garden.y,128,96);this.mapPng=map.toDataURL()
   this.plots=this.texture('garden',128,96)
   this.add.image(garden.x,garden.y,'garden').setOrigin(0).setDepth(-95)
   this.marker=this.add.graphics().setDepth(-94)
   this.effects=this.add.graphics().setDepth(-96)
   const home=this.texture('farmhouse',room.w,room.h);drawRoom(home.context);home.refresh();this.roomPng=home.canvas.toDataURL()
   this.playerTexture=this.texture('farmer',32,34)
   this.hero=this.add.image(this.px,this.py,'farmer').setOrigin(.5,30/34)
   const npc=this.texture('lina',32,34);farmer(npc.context,16,30,2,0,true);npc.refresh()
   this.npcs=this.add.image(lina.x,lina.y,'lina').setOrigin(.5,30/34).setDepth(lina.y)
   const keepMap=this.texture('castle-hall',castleRoom.w,castleRoom.h);drawCastle(keepMap.context);keepMap.refresh();this.castlePng=keepMap.canvas.toDataURL()
   this.gardenView=this.texture('royal-garden',60,35)
   this.add.image(royalGarden.x-30,royalGarden.y-20,'royal-garden').setOrigin(0).setDepth(-85)
   this.paintRoyalGarden()
   const avatars=this.texture('movement-atlas',512,544)
   for(let outfit=0;outfit<4;outfit++)for(let dir=0;dir<4;dir++)for(let frame=0;frame<4;frame++){
    const x=(outfit*4+dir)*32,y=frame*34
    farmer(avatars.context,x+16,y+30,dir,[0,1,0,-1][frame],false,0,outfit)
    avatars.add([outfit,dir,frame].join('-'),0,x,y,32,34)
   }
   avatars.refresh()
   this.villagers=villagers.map(v=>({route:villageRoute(v.home,v.work),sprite:this.add.image(v.home[0],v.home[1],'movement-atlas',v.outfit+'-2-0').setOrigin(.5,30/34),visible:false}))
   this.outdoors=this.children.list.filter(child=>child!==this.hero)
   this.roomView=this.add.image(0,0,'farmhouse').setOrigin(0).setDepth(-90).setVisible(false)
   this.castleView=this.add.image(0,0,'castle-hall').setOrigin(0).setDepth(-90).setVisible(false)
   this.cameras.main.setBounds(0,0,W,H).setRoundPixels(true)
   this.cameras.main.startFollow(this.hero,true,.12,.12)
   this.scale.on('resize',()=>this.zoom());this.zoom()
   this.input.on('pointermove',(p:Phaser.Input.Pointer)=>{p.updateWorldPoint(this.cameras.main);this.pointed=this.index(p.worldX,p.worldY)})
   this.input.on('pointerdown',(p:Phaser.Input.Pointer)=>{
    if(hooks.controls.paused||this.transitioning)return
    p.updateWorldPoint(this.cameras.main)
    if(this.inHouse){const target=this.features().find(place=>Math.hypot(place.x-p.worldX,place.y-p.worldY)<16&&this.near(place,22));if(target)this.interact();else this.destination={x:p.worldX,y:p.worldY};return}
    if(Math.hypot(keep.x-p.worldX,keep.y+8-p.worldY)<22&&this.near({x:keep.x,y:keep.y+8},25)){this.travel('castle');return}
    if(Math.hypot(door.x-p.worldX,door.y-p.worldY)<18&&this.near(door,24)){this.travel('house');return}
    const i=this.index(p.worldX,p.worldY)
    if(i>=0){if(this.reachable(i)){this.tile=i;this.use()}else hooks.context('Walk closer to that plot.');return}
    if(Math.hypot(p.worldX-lina.x,p.worldY-lina.y)<18&&this.near(lina,35)){this.interact();return}
    this.destination={x:p.worldX,y:p.worldY}
   })
   this.repaint()
   if(hooks.start?.map==='house')this.setLocation('house',roomBlocked(hooks.start.x,hooks.start.y)?inside:hooks.start)
   if(hooks.start?.map==='castle')this.setLocation('castle',castleBlocked(hooks.start.x,hooks.start.y)?castleEntry:hooks.start)
   actions={use:()=>this.use(),interact:()=>this.interact(),position:()=>({x:this.px,y:this.py,map:this.zone()}),map:()=>this.inCastle?this.castlePng:this.inHouse?this.roomPng:this.mapPng,avatar:()=>({x:this.px,y:this.py,map:this.zone(),dir:this.dir,moving:this.moving,outfit:hooks.appearance()}),clearInput:()=>{keyboard?.reset();this.destination=undefined}}
  }
  zone():Avatar['map']{return this.inCastle?'castle':this.inHouse?'house':'village'}
  features(){return this.inCastle?[...hallFixtures,{name:'Exit',...castleExit}]:roomPlaces}
  setLocation(zone:Avatar['map'],point:{x:number;y:number}){
   const home=zone!=='village'
   this.inCastle=zone==='castle';this.inHouse=home;this.destination=undefined;this.pointed=-1;this.tile=-1
   this.outdoors.forEach(child=>(child as Phaser.GameObjects.Image).setVisible(!home))
   this.roomView.setVisible(zone==='house');this.castleView.setVisible(zone==='castle')
   this.px=point.x;this.py=point.y;this.hero.setPosition(this.px,this.py)
   const camera=this.cameras.main
   if(home){camera.stopFollow().removeBounds().setBackgroundColor('#2d3834')}
   else{camera.setBounds(0,0,W,H).setBackgroundColor('#65964a');camera.startFollow(this.hero,true,.12,.12)}
   this.zoom()
   if(!home)camera.centerOn(this.px,this.py)
  }
  travel(zone:Avatar['map']){
   if(this.transitioning)return
   const camera=this.cameras.main
   this.transitioning=true
   camera.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE,()=>{
    this.setLocation(zone,zone==='castle'?castleEntry:zone==='house'?inside:this.inCastle?{x:keep.x,y:keep.y+10}:door);hooks.travel()
    camera.fadeIn(180,35,41,34)
    camera.once(Phaser.Cameras.Scene2D.Events.FADE_IN_COMPLETE,()=>{this.transitioning=false})
   })
   camera.fadeOut(150,35,41,34)
  }
  fixture(){return this.features().filter(p=>this.near(p,22)).sort((a,b)=>Math.hypot(a.x-this.px,a.y-this.py)-Math.hypot(b.x-this.px,b.y-this.py))[0]}
  zoom(){
   if(this.inHouse){const size=this.inCastle?castleRoom:room;this.cameras.main.setZoom(Math.min(4,this.scale.width/(size.w+5),this.scale.height/(size.h+4))).setFollowOffset(0,0).centerOn(size.w/2,size.h/2);return}
   this.cameras.main.setZoom(Math.max(1.45,Math.min(2.2,this.scale.width/570,this.scale.height/325))).setFollowOffset(0,this.scale.width>720?57:26)}
  near(p:{x:number;y:number},distance:number){return Math.hypot(this.px-p.x,this.py-p.y)<distance}
  index(x:number,y:number){const col=Math.floor((x-garden.x)/T),row=Math.floor((y-garden.y)/T);return col>=0&&col<8&&row>=0&&row<6?row*8+col:-1}
  center(i:number){return {x:garden.x+(i%8)*T+8,y:garden.y+Math.floor(i/8)*T+8}}
  reachable(i:number){return this.near(this.center(i),25)}
  target(){
   if(this.pointed>=0&&this.reachable(this.pointed))return this.pointed
   const i=this.index(this.px+(this.dir===1?-12:this.dir===3?12:0),this.py+(this.dir===0?-12:this.dir===2?12:0))
   if(i>=0&&this.reachable(i))return i
   const current=this.index(this.px,this.py);return current>=0?current:-1
  }
  use(){if(hooks.controls.paused||this.inHouse||this.transitioning)return;this.destination=undefined;hooks.apply(this.tile,hooks.controls.tool);if(this.tile>=0)this.effect=this.time.now+270;this.repaint()}
  interact(){
   if(hooks.controls.paused||this.transitioning)return
   this.destination=undefined
   if(this.inHouse){
    const place=this.fixture()
    if(place?.name==='Exit')this.travel('village')
    else if(place){if(place.name==='Bed')this.restUntil=this.time.now+940;hooks.interact(place.name)}
    return
   }
   if(this.near({x:keep.x,y:keep.y+8},24)){this.travel('castle');return}
   if(this.near(royalGarden,24)){hooks.interact('Royal garden');return}
   if(this.near(door,24)){this.travel('house');return}
   if(this.near(lina,35)||this.near(market,25))hooks.interact('shop')
   else if(this.villagers.some(v=>v.visible&&this.near(v.sprite,17))){
    const i=this.villagers.findIndex(v=>v.visible&&this.near(v.sprite,17));hooks.interact(villagers[i].name)
   }else if(this.near(sign,23))hooks.interact('sign')
   else if(buildings.some(b=>this.near(b,29)))hooks.interact(buildings.find(b=>this.near(b,29))!.name)
   else if(this.tile>=0&&ready(hooks.farm.plots[this.tile],hooks.now())){hooks.apply(this.tile,3);this.effect=this.time.now+270;this.repaint()}
   else hooks.interact('How to play')
  }
  repaint(){
   const c=this.plots.context;c.clearRect(0,0,128,96);const now=hooks.now()
   hooks.farm.plots.forEach((p,i)=>{
    const x=i%8*16,y=Math.floor(i/8)*16
    if(p.soil){
     const wet=p.watered!==undefined
     box(c,x,y+2,16,14,wet?'#76503e':'#9f6969')
     box(c,x+1,y+1,14,14,wet?'#855c49':'#b47a52')
     for(let j=0;j<3;j++){box(c,x+2+(j%2),y+4+j*4,12-j,1,wet?'#a4785a':'#ca9363');box(c,x+3,y+5+j*4,10,1,wet?'#6e4e42':'#a16c4b')}
    }else{box(c,x+1,y+2,14,13,'#929a55');box(c,x+4,y+10,6,2,'#ab9c63');box(c,x+10,y+4,1,4,'#6c8648')}
    if(p.crop===undefined)return
    const crop=crops[p.crop],stage=p.watered===undefined?1:Math.min(3,1+Math.floor((now-p.watered)/(crop.time*500)))
    box(c,x+6,y+11,5,2,'#64443a')
    box(c,x+7,y+8-stage,2,5+stage,'#355d3c')
    box(c,x+4,y+8-stage,4,2,'#589b48');box(c,x+9,y+6-stage,4,3,'#4b9244')
    box(c,x+5,y+7-stage,2,1,'#a1c15f');box(c,x+10,y+5-stage,2,1,'#9eb952')
    if(stage>1){box(c,x+5,y+4,3,3,'#76a950');box(c,x+9,y+2,3,3,'#7caa54')}
    if(stage===3){
     const wide=[1,2,5,7].includes(p.crop)
     box(c,x+(wide?4:6),y+7,wide?9:6,p.crop===3?6:5,'#674638')
     box(c,x+(wide?5:7),y+6,wide?7:4,5,crop.color)
     box(c,x+(wide?6:7),y+6,2,2,'#ffe0a3')
    }
   })
   this.plots.refresh()
  }
  paintRoyalGarden(){
   const count=hooks.villageGarden()
   if(this.gardenCount===count)return
   this.gardenCount=count
   const c=this.gardenView.context;c.clearRect(0,0,60,35)
   box(c,0,7,60,22,'#53644b');box(c,2,8,56,17,'#a49b75')
   for(let i=0;i<8;i++){
    const x=5+(i%4)*13,y=9+Math.floor(i/4)*8
    box(c,x,y,11,7,'#875b50');box(c,x+1,y+1,9,1,'#b9805f')
    if(i<count){box(c,x+5,y,1,6,'#355d45');box(c,x+3,y,5,2,'#79a858');box(c,x+4,y-1,3,2,i%2?'#e18791':'#e6bb63')}
   }
   box(c,25,26,2,9,'#5d4438');box(c,17,23,19,5,'#ba895b');box(c,19,24,14,1,'#e2bd84')
   this.gardenView.refresh()
  }
  updateNeighbors(time:number,dt:number){
   const zone=this.zone(),targets=new Set<string>(),identities=new Set<string>()
   const t=1-Math.exp(-dt/85)
   for(const [session,p] of hooks.peers()){
    if(p.map!==zone||zone==='house'||performance.now()-p.seen>5500||identities.has(p.player))continue
    identities.add(p.player);targets.add(session)
    let view=this.avatars.get(session)
    if(!view){
     const sprite=this.add.image(p.x,p.y,'movement-atlas').setOrigin(.5,30/34)
     const label=this.add.text(p.x,p.y-30,p.name,{fontFamily:'monospace',fontSize:'8px',backgroundColor:'#323736',color:'#ffe5ab',padding:{x:2,y:1}}).setOrigin(.5,1).setDepth(1000)
     view={sprite,label};this.avatars.set(session,view)
    }
    const {sprite,label}=view
    sprite.setPosition(sprite.x+(p.x-sprite.x)*t,sprite.y+(p.y-sprite.y)*t).setDepth(p.y)
    sprite.setFrame([p.outfit,p.dir,p.moving?Math.floor(time/92)%4:0].join('-'))
    label.setPosition(sprite.x,sprite.y-26).setText(p.name)
   }
   for(const [key,view] of this.avatars)if(!targets.has(key)){view.sprite.destroy();view.label.destroy();this.avatars.delete(key)}
   const minute=(hooks.now()/800)%1440
   this.villagers.forEach(({sprite,route},i)=>{
    const state=zone==='village'?routine(minute,i*17,route):null
    this.villagers[i].visible=!!state;sprite.setVisible(!!state)
    if(state){
     sprite.setPosition(state.x,state.y).setDepth(state.y)
     const frame=state.walking?Math.floor(time/102)%4:Math.floor(time/440)%4===1?1:0
     sprite.setFrame([villagers[i].outfit,state.dir,frame].join('-'))
    }
   })
  }
  update(time:number,dt:number){
   if(!this.hero)return
   const ctrl=hooks.controls
   let dx=0,dy=0
   if(hooks.ambient){this.cameras.main.setFollowOffset(Math.sin(time/5900)*15,48+Math.sin(time/7800)*11)}
   if(!ctrl.paused&&!editable(document.activeElement)&&!this.transitioning&&time>=this.restUntil){
    const direction=keyboard?.vector()
    dx=(direction?.x??0)+ctrl.x
    dy=(direction?.y??0)+ctrl.y
    if(dx||dy){this.destination=undefined;this.pointed=-1}
    if(this.destination){dx=this.destination.x-this.px;dy=this.destination.y-this.py;if(Math.hypot(dx,dy)<3){this.destination=undefined;dx=dy=0}}
   }
   const length=Math.hypot(dx,dy),pace=Math.min(dt,33)*.096
   this.moving=false
   const blocks=this.inCastle?castleBlocked:this.inHouse?roomBlocked:blocked
   if(length>.12){
    this.dir=Math.abs(dx)>Math.abs(dy)?(dx<0?1:3):(dy<0?0:2)
    const x=this.px+dx/length*pace,y=this.py+dy/length*pace
    if(!blocks(x,this.py)){this.moving=this.moving||x!==this.px;this.px=x}
    if(!blocks(this.px,y)){this.moving=this.moving||y!==this.py;this.py=y}
    if(this.moving){this.walk+=dt;hooks.moved()}else this.destination=undefined
   }
   this.tile=this.inHouse?-1:this.target()
   this.hero.setPosition(this.px,this.py).setDepth(this.py)
   const step=this.moving?[0,1,0,-1][Math.floor(this.walk/92)%4]:0
   const resting=time<this.restUntil
   const frame=[this.dir,step,time<this.effect,hooks.appearance(),resting].join(',')
   if(frame!==this.lastFrame){const c=this.playerTexture.context;c.clearRect(0,0,32,34);farmer(c,16,30,this.dir,step,false,Number(time<this.effect),hooks.appearance());if(resting){box(c,22,3,6,1,'#fff0b8');box(c,24,4,3,1,'#fff0b8');box(c,23,5,2,1,'#fff0b8');box(c,22,6,6,1,'#fff0b8')}this.playerTexture.refresh();this.lastFrame=frame}
   const second=Math.floor(time/270)
   if(!this.inHouse&&second!==this.clock){
    this.clock=second;this.repaint();this.effects.clear()
    for(let i=0;i<54;i++){
     const y=(i*37+time*.016)%H;if(bridges.some(b=>Math.abs(b-y)<17))continue
     const x=shore(y)+8+(i*13)%(riverWidth(y)-18)
     this.effects.fillStyle(i%4===0?0xa5d9c0:0x7ab8b0,.32+.18*Math.sin(i+time/420)).fillRect(Math.round(x),Math.round(y),i%6+2,1)
    }
   }
   this.paintRoyalGarden()
   this.updateNeighbors(time,dt)
   this.marker.clear()
   if(this.tile>=0){
    const {x,y}=this.center(this.tile);this.marker.lineStyle(1,0xffedb0,.92).strokeRect(x-7,y-7,14,14)
   }
   const fixture=this.inHouse?this.fixture():null
   const hint=this.inHouse?(fixture?'E  '+(fixture.name==='Exit'?'Go outside':fixture.name):''):this.near({x:keep.x,y:keep.y+8},24)?'E  Enter Tala Keep':this.near(royalGarden,24)?'E  Royal garden':this.near(door,24)?'E  Enter farmhouse':(this.near(lina,35)||this.near(market,25))?'E  Talk to Lina':this.near(sign,23)?'E  Read the river sign':this.tile>=0?'Space  Use tool on plot':''
   if(hint!==this.lastPrompt){hooks.context(hint);this.lastPrompt=hint}
  }
 }
 const game=new Phaser.Game({type:Phaser.AUTO,parent,pixelArt:true,antialias:false,backgroundColor:'#65964a',scale:{mode:Phaser.Scale.RESIZE,width:parent.clientWidth,height:parent.clientHeight},scene:Village,input:{keyboard:false},banner:false,audio:{noAudio:true}})
 return {destroy:()=>{keyboard?.destroy();game.destroy(true)},actions:()=>actions}
}



