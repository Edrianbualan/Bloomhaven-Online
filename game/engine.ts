import * as Phaser from 'phaser'
import {bindMovement,editable} from './input'
import {blocked,box,buildings,cottageFinish,bridges,farmer,garden,ground,H,lina,riverWidth,scenery,shore,sign,spawn,T,W} from './world'
import {crops,ready,type Farm} from './farm'
import {door,drawFurniture,drawPlans,drawRoom,houseFinish,inside,room,roomBlocked,roomPlaces} from './house'
import {castleBlocked,castleEntry,castleExit,castleExterior,castleRoom,drawCastle,hallFixtures,keep,market,royalGarden} from './medieval'
import {routine,villageRoute,villagers} from './villagers'
import type {Avatar,Peer} from './kingdom'
import {CHUNK,REGION_W,REGION_H,gate,trailEntry,trailGate,trailSite,outdoorsBlocked,paintChunk,paintDragon,regionById,type RegionId} from './regions'
import {blades,dragonStage,type Dragon} from './journey'
export type Checkpoint={x:number;y:number;map?:'village'|'house'|'castle'|RegionId}
export type Controls={x:number;y:number;paused:boolean;tool:number}
export type GameHooks={farm:Farm; now:()=>number; appearance:()=>number; start?:Checkpoint; dragon:()=>Dragon|null; blade:()=>number; houseLevel:()=>number; houseFurniture:()=>string[]; peers:()=>ReadonlyMap<string,Peer>; hidden:(player:string)=>boolean; villageGarden:()=>number; villageDevelopment:()=>number; travel:()=>void; ambient?:boolean; controls:Controls; apply:(i:number,tool:number)=>void; interact:(place:string)=>void; moved:()=>void; context:(label:string)=>void}
export type GameActions={use:()=>void; interact:()=>void; position:()=>Checkpoint; map:()=>string; clearInput:()=>void; avatar:()=>Omit<Avatar,'name'>; go:(zone:'village'|RegionId,air?:boolean)=>void}
export function launch(parent:HTMLElement,hooks:GameHooks){
 let actions:GameActions|undefined
 const keyboard=hooks.ambient?undefined:bindMovement(()=>!hooks.controls.paused)
 class Village extends Phaser.Scene {
  px=hooks.start&&!blocked(hooks.start.x,hooks.start.y)?hooks.start.x:spawn.x;py=hooks.start&&!blocked(hooks.start.x,hooks.start.y)?hooks.start.y:spawn.y;dir=2;moving=false;walk=0;effect=0;tile=-1;pointed=-1;clock=-1;lastFrame='';lastPrompt='';destination?:{x:number;y:number}
  region?:RegionId
  chunks=new Map<string,{view:Phaser.GameObjects.Image}>()
  chunkCenter=''
  houseSkinLevel=-1;houseSkinFurniture='';homeSkin!:Phaser.Textures.CanvasTexture;cottageSkin!:Phaser.Textures.CanvasTexture
  companion!:Phaser.GameObjects.Image
  sanctuary!:Phaser.GameObjects.Image
  inHouse=false;inCastle=false;castleView!:Phaser.GameObjects.Image;castlePng='';keepSkinLevel=-1
  gardenView!:Phaser.Textures.CanvasTexture;gardenCount=-1;gardenDevelopment=-1
  avatars=new Map<string,{sprite:Phaser.GameObjects.Image;label:Phaser.GameObjects.Text;dragon:Phaser.GameObjects.Image}>()
  workMarks!:Phaser.GameObjects.Graphics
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
   const keepArt=this.texture('tala-keep-exterior',184,136)
   const k=keepArt.context;k.save();k.translate(92,127);k.scale(1.47,1.34);k.translate(-keep.x,-keep.y);castleExterior(k);k.restore()
   keepArt.refresh()
   this.add.image(keep.x-92,keep.y-127,'tala-keep-exterior').setOrigin(0).setDepth(keep.y)
   mapContext.drawImage(keepArt.canvas,keep.x-92,keep.y-127)
   mapContext.fillStyle='#a47852';mapContext.fillRect(garden.x,garden.y,128,96);this.mapPng=map.toDataURL()
   this.plots=this.texture('garden',128,96)
   this.add.image(garden.x,garden.y,'garden').setOrigin(0).setDepth(-95)
   this.marker=this.add.graphics().setDepth(-94)
   this.effects=this.add.graphics().setDepth(-96)
   this.homeSkin=this.texture('farmhouse',room.w,room.h)
   this.cottageSkin=this.texture('cottage-upgrade',148,100)
   this.add.image(325,152,'cottage-upgrade').setOrigin(0).setDepth(244)
   this.renderHouseLevel()
   this.playerTexture=this.texture('farmer',32,34)
   this.hero=this.add.image(this.px,this.py,'farmer').setOrigin(.5,30/34)
   const npc=this.texture('lina',32,34);farmer(npc.context,16,30,2,0,true);npc.refresh()
   this.npcs=this.add.image(lina.x,lina.y,'lina').setOrigin(.5,30/34).setDepth(lina.y)
   const keepMap=this.texture('castle-hall',castleRoom.w,castleRoom.h);drawCastle(keepMap.context);keepMap.refresh();this.castlePng=keepMap.canvas.toDataURL()
   this.gardenView=this.texture('royal-garden',60,35)
   this.add.image(royalGarden.x-30,royalGarden.y-20,'royal-garden').setOrigin(0).setDepth(-85)
   this.paintRoyalGarden();this.renderKeepDevelopment()
   const avatars=this.texture('movement-atlas',512,544)
   for(let outfit=0;outfit<4;outfit++)for(let dir=0;dir<4;dir++)for(let frame=0;frame<4;frame++){
    const x=(outfit*4+dir)*32,y=frame*34
    farmer(avatars.context,x+16,y+30,dir,[0,1,0,-1][frame],false,0,outfit)
    avatars.add([outfit,dir,frame].join('-'),0,x,y,32,34)
   }
   avatars.refresh()
   this.villagers=villagers.map(v=>({route:villageRoute(v.home,v.work),sprite:this.add.image(v.home[0],v.home[1],'movement-atlas',v.outfit+'-2-0').setOrigin(.5,30/34),visible:false}))
   this.workMarks=this.add.graphics().setDepth(920)
   this.outdoors=this.children.list.filter(child=>child!==this.hero)
   this.roomView=this.add.image(0,0,'farmhouse').setOrigin(0).setDepth(-90).setVisible(false)
   this.castleView=this.add.image(0,0,'castle-hall').setOrigin(0).setDepth(-90).setVisible(false)
   this.companion=this.add.image(this.px-18,this.py,'__DEFAULT').setVisible(false).setOrigin(.5,.91)
   this.sanctuary=this.add.image(640,505,'__DEFAULT').setVisible(false).setOrigin(.5,.91)
   this.cameras.main.setBounds(0,0,W,H).setRoundPixels(true)
   this.cameras.main.startFollow(this.hero,true,.12,.12)
   this.scale.on('resize',()=>this.zoom());this.zoom()
   this.input.on('pointermove',(p:Phaser.Input.Pointer)=>{p.updateWorldPoint(this.cameras.main);this.pointed=this.index(p.worldX,p.worldY)})
   this.input.on('pointerdown',(p:Phaser.Input.Pointer)=>{
    if(hooks.controls.paused||this.transitioning)return
    p.updateWorldPoint(this.cameras.main)
    if(this.region){
     if([trailGate,trailSite].some(point=>Math.hypot(point.x-p.worldX,point.y-p.worldY)<20&&this.near(point,26)))this.interact()
     else this.destination={x:p.worldX,y:p.worldY}
     return
    }
    if(Math.hypot(gate.x-p.worldX,gate.y-p.worldY)<17&&this.near(gate,24)){hooks.interact('World atlas');return}
    if(this.inHouse){const target=this.features().find(place=>Math.hypot(place.x-p.worldX,place.y-p.worldY)<16&&this.near(place,22));if(target)this.interact();else this.destination={x:p.worldX,y:p.worldY};return}
    if(Math.hypot(keep.x-p.worldX,keep.y+8-p.worldY)<22&&this.near({x:keep.x,y:keep.y+8},25)){this.travel('castle');return}
    if(Math.hypot(door.x-p.worldX,door.y-p.worldY)<18&&this.near(door,24)){this.travel('house');return}
    const i=this.index(p.worldX,p.worldY)
    if(i>=0){if(this.reachable(i)){this.tile=i;this.use()}else hooks.context('Walk closer to that plot.');return}
    if(Math.hypot(p.worldX-lina.x,p.worldY-lina.y)<18&&this.near(lina,35)){this.interact();return}
    this.destination={x:p.worldX,y:p.worldY}
   })
   const marker=this.texture('trail-marker',30,18)
   box(marker.context,3,2,24,8,'#513d37');box(marker.context,4,3,22,5,'#bd9470');box(marker.context,14,9,3,7,'#7d583e');marker.refresh()
   const signpost=this.add.image(gate.x+14,gate.y,'trail-marker').setOrigin(.5,1).setDepth(gate.y)
   this.outdoors.push(signpost)
   this.repaint()
   const initialRegion=regionById(hooks.start?.map)
   if(initialRegion&&hooks.start)this.setLocation(initialRegion.id,outdoorsBlocked(hooks.start.x,hooks.start.y,initialRegion.id)?trailEntry:hooks.start)
   if(hooks.start?.map==='house')this.setLocation('house',roomBlocked(hooks.start.x,hooks.start.y)?inside:hooks.start)
   if(hooks.start?.map==='castle')this.setLocation('castle',castleBlocked(hooks.start.x,hooks.start.y)?castleEntry:hooks.start)
   actions={use:()=>this.use(),interact:()=>this.interact(),position:()=>({x:this.px,y:this.py,map:this.zone()}),map:()=>this.inCastle?this.castlePng:this.inHouse?this.roomPng:this.mapPng,avatar:()=>({x:this.px,y:this.py,map:this.zone(),dir:this.dir,moving:this.moving,outfit:hooks.appearance()}),clearInput:()=>{keyboard?.reset();this.destination=undefined},go:(zone,air)=>this.travel(zone,air)}
  }
  zone():Avatar['map']{return this.region??(this.inCastle?'castle':this.inHouse?'house':'village')}
  features(){return this.inCastle?[...hallFixtures,{name:'Exit',...castleExit}]:roomPlaces}
  setLocation(zone:Avatar['map'],point:{x:number;y:number}){
   const previous=this.region
   this.region=regionById(zone)?.id
   if(previous!==this.region){for(const [key,chunk] of this.chunks){chunk.view.destroy();this.textures.remove(key)}this.chunks.clear();this.chunkCenter=''}
   const home=zone==='house'||zone==='castle'
   this.inCastle=zone==='castle';this.inHouse=home;this.destination=undefined;this.pointed=-1;this.tile=-1
   this.outdoors.forEach(child=>(child as Phaser.GameObjects.Image).setVisible(zone==='village'))
   this.roomView.setVisible(zone==='house');this.castleView.setVisible(zone==='castle')
   this.px=point.x;this.py=point.y;this.hero.setPosition(this.px,this.py)
   const camera=this.cameras.main
   if(home){camera.stopFollow().removeBounds().setBackgroundColor('#2d3834')}
   else{camera.setBounds(0,0,this.region?REGION_W:W,this.region?REGION_H:H).setBackgroundColor('#65964a');camera.startFollow(this.hero,true,.12,.12)}
   this.zoom()
   if(!home)camera.centerOn(this.px,this.py)
   this.companion.setPosition(point.x-20,point.y);this.paintRegion()
  }
  travel(zone:Avatar['map'],air=false){
   if(this.transitioning)return
   const camera=this.cameras.main
   this.transitioning=true
   camera.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE,()=>{
    this.setLocation(zone,regionById(zone)?trailEntry:zone==='castle'?castleEntry:zone==='house'?inside:this.region?gate:this.inCastle?{x:keep.x,y:keep.y+10}:door);hooks.travel()
    camera.fadeIn(air?440:180,air?164:35,air?198:41,air?206:34)
    camera.once(Phaser.Cameras.Scene2D.Events.FADE_IN_COMPLETE,()=>{this.transitioning=false})
   })
   camera.fadeOut(air?360:150,air?164:35,air?198:41,air?206:34)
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
  use(){if(hooks.controls.paused||this.inHouse||this.region||this.transitioning)return;this.destination=undefined;hooks.apply(this.tile,hooks.controls.tool);if(this.tile>=0)this.effect=this.time.now+270;this.repaint()}
  interact(){
   if(hooks.controls.paused||this.transitioning)return
   this.destination=undefined
   if(this.region){
    if(this.near(trailGate,25))hooks.interact(this.region==='coral'?'Coral fishing pier':'World atlas')
    else if(this.near(trailSite,25))hooks.interact('Dragon sanctuary')
    return
   }
   if(this.inHouse){
    const place=this.fixture()
    if(place?.name==='Exit')this.travel('village')
    else if(place){if(place.name==='Bed')this.restUntil=this.time.now+940;hooks.interact(place.name)}
    return
   }
   if(this.near(gate,23)){hooks.interact('World atlas');return}
   if(this.near({x:keep.x,y:keep.y+8},24)){this.travel('castle');return}
   if(this.near(royalGarden,24)){hooks.interact('Royal garden');return}
   if(this.near(door,24)){this.travel('house');return}
   if(this.near({x:203,y:293},25)){hooks.interact('Ironleaf Smithy');return}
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
  renderHouseLevel(){
   const level=hooks.houseLevel()
   const furniture=hooks.houseFurniture(),signature=furniture.join(',')
   if(this.houseSkinLevel===level&&this.houseSkinFurniture===signature)return
   this.houseSkinLevel=level;this.houseSkinFurniture=signature
   const r=this.homeSkin.context;r.clearRect(0,0,room.w,room.h);drawRoom(r);houseFinish(r,level);drawFurniture(r,furniture);drawPlans(r);this.homeSkin.refresh()
   this.roomPng=this.homeSkin.canvas.toDataURL()
   const c=this.cottageSkin.context;c.clearRect(0,0,148,100);c.save();c.translate(-325,-152);cottageFinish(c,level);c.restore();this.cottageSkin.refresh()
  }
  paintRegion(){
   if(!this.region)return
   const x=Math.floor(this.px/CHUNK),y=Math.floor(this.py/CHUNK),camera=this.cameras.main
   const rx=Math.ceil(this.scale.width/camera.zoom/CHUNK/2)+1,ry=Math.ceil(this.scale.height/camera.zoom/CHUNK/2)+1
   const center=[x,y,rx,ry].join(',')
   if(this.chunkCenter===center)return
   this.chunkCenter=center
   for(const [key,chunk] of this.chunks){
    const [cx,cy]=key.split(':').slice(1).map(Number)
    if(Math.abs(cx-x)>rx||Math.abs(cy-y)>ry){chunk.view.destroy();this.textures.remove(key);this.chunks.delete(key)}
   }
   for(let cy=Math.max(0,y-ry);cy<=Math.min(Math.ceil(REGION_H/CHUNK)-1,y+ry);cy++)
    for(let cx=Math.max(0,x-rx);cx<=Math.min(Math.ceil(REGION_W/CHUNK)-1,x+rx);cx++){
     const key=this.region+':'+cx+':'+cy
     if(this.chunks.has(key))continue
     const texture=this.texture(key,CHUNK,CHUNK)
     paintChunk(texture.context,this.region,cx*CHUNK,cy*CHUNK);texture.refresh()
     this.chunks.set(key,{view:this.add.image(cx*CHUNK,cy*CHUNK,key).setOrigin(0).setDepth(-101)})
    }
  }
  dragonTexture(kind:number,stage:number,frame:number){
   const key=['drake',kind,stage,frame].join('-')
   if(!this.textures.exists(key)){const art=this.texture(key,48,44);paintDragon(art.context,22,39,frame,stage,kind);art.refresh()}
   return key
  }
  updateDragons(time:number,dt:number){
   const dragon=hooks.dragon(),visible=!!dragon&&!this.inHouse&&!hooks.ambient
   if(visible&&!this.companion.visible)this.companion.setPosition(this.px-23,this.py+10)
   this.companion.setVisible(visible)
   if(visible&&dragon){
    const x=this.px+(this.dir===1?23:-23),y=this.py+10
    const t=1-Math.exp(-dt/210)
    this.companion.setPosition(this.companion.x+(x-this.companion.x)*t,this.companion.y+(y-this.companion.y)*t)
    this.companion.setDepth(this.companion.y).setScale(.85+dragonStage(dragon.bond)*.18).setTexture(this.dragonTexture(dragon.kind,dragonStage(dragon.bond),Math.floor(time/(this.moving?145:530))%2))
   }
   const flying=this.region==='dragonreach'||!!hooks.ambient
   this.sanctuary.setVisible(flying)
   if(flying){
    const base=hooks.ambient?{x:385,y:278}:{x:641,y:485}
    this.sanctuary.setPosition(base.x+Math.sin(time/1450)*54,base.y+Math.cos(time/1100)*12).setDepth(850)
     .setTexture(this.dragonTexture(4,2,Math.floor(time/135)%2))
   }
  }
  paintRoyalGarden(){
   const count=hooks.villageGarden()
   const development=hooks.villageDevelopment()
   if(this.gardenCount===count&&this.gardenDevelopment===development)return
   this.gardenCount=count;this.gardenDevelopment=development
   const c=this.gardenView.context;c.clearRect(0,0,60,35)
   box(c,0,7,60,22,'#53644b');box(c,2,8,56,17,'#a49b75')
   for(let i=0;i<8;i++){
    const x=5+(i%4)*13,y=9+Math.floor(i/4)*8
    box(c,x,y,11,7,'#875b50');box(c,x+1,y+1,9,1,'#b9805f')
    if(i<count){box(c,x+5,y,1,6,'#355d45');box(c,x+3,y,5,2,'#79a858');box(c,x+4,y-1,3,2,i%2?'#e18791':'#e6bb63')}
   }
   box(c,25,26,2,9,'#5d4438');box(c,17,23,19,5,'#ba895b');box(c,19,24,14,1,'#e2bd84')
   if(development>=1){box(c,1,4,2,5,'#73503a');box(c,0,2,4,3,'#d4ab70');box(c,57,4,2,5,'#73503a');box(c,56,2,4,3,'#d4ab70')}
   if(development>=2){box(c,21,4,18,3,'#735247');box(c,23,2,14,3,'#ad7157');box(c,25,1,10,2,'#dcae77')}
   if(development>=3){box(c,5,29,8,3,'#8d795a');box(c,6,30,6,1,'#d5bd8d');box(c,46,29,8,3,'#8d795a');box(c,47,30,6,1,'#d5bd8d')}
   if(development>=4){box(c,27,6,6,5,'#5a7180');box(c,28,7,4,3,'#8fc2ba');box(c,29,5,2,2,'#d9e3c4')}
   if(development>=5){box(c,18,31,24,3,'#6d4b3c');box(c,20,28,20,4,'#865d47');box(c,22,27,16,2,'#c39462');box(c,25,26,10,2,'#e6bf7e')}
   this.gardenView.refresh()
  }
  renderKeepDevelopment(){
   const level=hooks.villageDevelopment()
   if(this.keepSkinLevel===level)return
   this.keepSkinLevel=level
   const art=this.textures.get('tala-keep-exterior') as Phaser.Textures.CanvasTexture,c=art.context
   c.clearRect(0,0,184,136);c.save();c.translate(92,127);c.scale(1.47,1.34);c.translate(-keep.x,-keep.y);castleExterior(c,level);c.restore();art.refresh()
  }
  updateNeighbors(time:number,dt:number){
   const zone=this.zone(),targets=new Set<string>(),identities=new Set<string>()
   const t=1-Math.exp(-dt/85)
   for(const [session,p] of hooks.peers()){
    if(hooks.hidden(p.player)||p.map!==zone||zone==='house'||performance.now()-p.seen>5500||identities.has(p.player))continue
    identities.add(p.player);targets.add(session)
    let view=this.avatars.get(session)
    if(!view){
     const sprite=this.add.image(p.x,p.y,'movement-atlas').setOrigin(.5,30/34)
     const label=this.add.text(p.x,p.y-30,p.name,{fontFamily:'monospace',fontSize:'8px',backgroundColor:'#323736',color:'#ffe5ab',padding:{x:2,y:1}}).setOrigin(.5,1).setDepth(1000)
     const dragon=this.add.image(p.x-19,p.y,'__DEFAULT').setOrigin(.5,.91).setVisible(false)
     view={sprite,label,dragon};this.avatars.set(session,view)
    }
    const {sprite,label,dragon}=view
    sprite.setPosition(sprite.x+(p.x-sprite.x)*t,sprite.y+(p.y-sprite.y)*t).setDepth(p.y)
    sprite.setFrame([p.outfit,p.dir,p.moving?Math.floor(time/92)%4:0].join('-'))
    label.setPosition(sprite.x,sprite.y-26).setText(p.name)
    dragon.setVisible(!!p.dragon)
    if(p.dragon)dragon.setPosition(sprite.x-21,sprite.y+8).setDepth(sprite.y+7)
     .setTexture(this.dragonTexture(p.dragon.kind,p.dragon.stage,Math.floor(time/165)%2)).setScale(.85+p.dragon.stage*.18)
   }
   for(const [key,view] of this.avatars)if(!targets.has(key)){view.sprite.destroy();view.label.destroy();view.dragon.destroy();this.avatars.delete(key)}
   const minute=(hooks.now()/800)%1440
   this.workMarks.clear()
   this.villagers.forEach(({sprite,route},i)=>{
    const state=zone==='village'?routine(minute,i*17,route):null
    this.villagers[i].visible=!!state;sprite.setVisible(!!state)
    if(state){
     sprite.setPosition(state.x,state.y).setDepth(state.y)
     const frame=state.walking?Math.floor(time/102)%4:Math.floor(time/440)%4===1?1:0
     sprite.setFrame([villagers[i].outfit,state.dir,frame].join('-'))
     if(state.phase==='work')this.drawWork(villagers[i].job,state.x,state.y,time+i*119)
    }
   })
  }
  drawWork(job:string,x:number,y:number,t:number){
   const g=this.workMarks,k=Math.floor(t/360)%4
   const block=(a:number,b:number,w:number,h:number,col:number)=>g.fillStyle(col).fillRect(Math.round(x+a),Math.round(y+b),w,h)
   if(job==='Farmer'){
    block(7,-1,12,4,0x855c46);block(12,-4,2,4,0x67a453)
    if(k===0){block(12,-4,5,2,0xd9a658);block(8,-10,1,9,0xcd995f)}
    if(k===1||k===2){block(7,-11,5,4,0x508aa2);block(13,-7,1,2,0x9dd2d4);block(15,-4,1,2,0x8cc1cf)}
    if(k===3)block(11,-9,4,3,0xe9a966)
   }else if(job==='Builder'||job==='Blacksmith'){
    block(8,-3,11,5,job==='Builder'?0xa78366:0x56636b);block(10,-5,7,2,0xc3ae8e)
    block(7,-13+k*2,2,7,0x99684a);block(6,-15+k*2,5,2,0xcac4aa)
    if(k===3){block(14,-8,2,2,0xf5d17e);block(17,-6,2,1,0xce9361)}
   }else if(job==='Fisherman'){
    block(7,-12,9,1,0xad8555);block(15,-11,1,9,0xe4d4a6);block(15,-2+k%2,3,2,0xb4675b)
   }else if(job==='Merchant'||job==='Baker'){
    block(7,-3,13,4,0xaa7452)
    for(let n=0;n<3;n++)block(8+n*4,-5-(k===n?2:0),3,3,job==='Baker'?0xf5d297:0xdb8676)
   }else if(job==='Dragon keeper'){
    block(7,-3,8,3,0x79a884);block(11,-5-k%2,3,3,0xd1c388);block(14,-6,2,1,0xa6bf88)
   }else{block(7,-10,4,7,0xb69469);block(8,-9,2,1,0xe8d1a4)}
  }
  update(time:number,dt:number){
   if(!this.hero)return
   const ctrl=hooks.controls
   let dx=0,dy=0
   if(hooks.ambient){this.cameras.main.setFollowOffset(103+Math.sin(time/5900)*15,48+Math.sin(time/7800)*11)}
   if(!ctrl.paused&&!editable(document.activeElement)&&!this.transitioning&&time>=this.restUntil){
    const direction=keyboard?.vector()
    dx=(direction?.x??0)+ctrl.x
    dy=(direction?.y??0)+ctrl.y
    if(dx||dy){this.destination=undefined;this.pointed=-1}
    if(this.destination){dx=this.destination.x-this.px;dy=this.destination.y-this.py;if(Math.hypot(dx,dy)<3){this.destination=undefined;dx=dy=0}}
   }
   const length=Math.hypot(dx,dy),pace=Math.min(dt,33)*.096
   this.moving=false
   const blocks=this.region?(x:number,y:number)=>outdoorsBlocked(x,y,this.region):this.inCastle?castleBlocked:this.inHouse?roomBlocked:blocked
   if(length>.12){
    this.dir=Math.abs(dx)>Math.abs(dy)?(dx<0?1:3):(dy<0?0:2)
    const x=this.px+dx/length*pace,y=this.py+dy/length*pace
    if(!blocks(x,this.py)){this.moving=this.moving||x!==this.px;this.px=x}
    if(!blocks(this.px,y)){this.moving=this.moving||y!==this.py;this.py=y}
    if(this.moving){this.walk+=dt;hooks.moved()}else this.destination=undefined
   }
   this.tile=this.inHouse||this.region?-1:this.target()
   this.hero.setPosition(this.px,this.py).setDepth(this.py)
   const step=this.moving?[0,1,0,-1][Math.floor(this.walk/92)%4]:0
   const resting=time<this.restUntil
   const frame=[this.dir,step,time<this.effect,hooks.appearance(),resting,hooks.blade()].join(',')
   if(frame!==this.lastFrame){const c=this.playerTexture.context;c.clearRect(0,0,32,34);farmer(c,16,30,this.dir,step,false,Number(time<this.effect),hooks.appearance());const blade=blades[hooks.blade()-1];if(blade){for(let n=0;n<8;n++)box(c,22+n,23-n,2,2,blade.color);box(c,22,22,4,1,'#b68253')}if(resting){box(c,22,3,6,1,'#fff0b8');box(c,24,4,3,1,'#fff0b8');box(c,23,5,2,1,'#fff0b8');box(c,22,6,6,1,'#fff0b8')}this.playerTexture.refresh();this.lastFrame=frame}
   const second=Math.floor(time/270)
   if(!this.inHouse&&!this.region&&second!==this.clock){
    this.clock=second;this.repaint();this.effects.clear()
    for(let i=0;i<54;i++){
     const y=(i*37+time*.016)%H;if(bridges.some(b=>Math.abs(b-y)<17))continue
     const x=shore(y)+8+(i*13)%(riverWidth(y)-18)
     this.effects.fillStyle(i%4===0?0xa5d9c0:0x7ab8b0,.32+.18*Math.sin(i+time/420)).fillRect(Math.round(x),Math.round(y),i%6+2,1)
    }
   }
   this.paintRoyalGarden();this.renderKeepDevelopment()
   this.updateNeighbors(time,dt)
   this.renderHouseLevel();this.paintRegion();this.updateDragons(time,dt)
   this.marker.clear()
   if(this.tile>=0){
    const {x,y}=this.center(this.tile);this.marker.lineStyle(1,0xffedb0,.92).strokeRect(x-7,y-7,14,14)
   }
   const fixture=this.inHouse?this.fixture():null
   const hint=this.region?(this.near(trailGate,25)?'E  Travel stone':this.near(trailSite,25)?'E  '+regionById(this.region)?.feature:''):this.inHouse?(fixture?'E  '+(fixture.name==='Exit'?'Go outside':fixture.name):''):this.near(gate,23)?'E  Open world atlas':this.near({x:keep.x,y:keep.y+8},24)?'E  Enter Tala Keep':this.near(royalGarden,24)?'E  Royal garden':this.near({x:203,y:293},25)?'E  Ironleaf Smithy':this.near(door,24)?'E  Enter farmhouse':(this.near(lina,35)||this.near(market,25))?'E  Talk to Lina':this.near(sign,23)?'E  Read the river sign':this.tile>=0?'Space  Use tool on plot':''
   if(hint!==this.lastPrompt){hooks.context(hint);this.lastPrompt=hint}
  }
 }
 const game=new Phaser.Game({type:Phaser.AUTO,parent,pixelArt:true,antialias:false,backgroundColor:'#65964a',scale:{mode:Phaser.Scale.RESIZE,width:parent.clientWidth,height:parent.clientHeight},scene:Village,input:{keyboard:false},banner:false,audio:{noAudio:true}})
 return {destroy:()=>{keyboard?.destroy();game.destroy(true)},actions:()=>actions}
}
