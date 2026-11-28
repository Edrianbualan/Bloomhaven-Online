export const REGION_W=1360,REGION_H=1152,CHUNK=160
export const gate={x:421,y:468}
export const regions=[
 {id:'whisperwood',name:'Whisperwood Forest',ground:'#516b46',light:'#709354',rock:'#546657',water:'#386d70',feature:'Mushroom grove',reward:'Silvercap spore'},
 {id:'ironhold',name:'Ironhold Kingdom',ground:'#64665d',light:'#8c8d7a',rock:'#5a5050',water:'#49777e',feature:'Crystal quarry',reward:'Copperglass geode'},
 {id:'frostvale',name:'Frostvale Kingdom',ground:'#a3b7b5',light:'#ced8cd',rock:'#667e86',water:'#648ba0',feature:'Glacier overlook',reward:'Frostglass shard'},
 {id:'sunridge',name:'Sunridge Town',ground:'#8d8052',light:'#aea355',rock:'#8b7459',water:'#507d72',feature:'Harvest terrace',reward:'Sunwheat sheaf'},
 {id:'coral',name:'Coral Islands',ground:'#a69567',light:'#c5b479',rock:'#80725d',water:'#459a9c',feature:'Tide pools',reward:'Coral shell'},
 {id:'moonveil',name:'Moonveil Forest',ground:'#4c5267',light:'#706488',rock:'#5f526e',water:'#4e6290',feature:'Moonstone ruins',reward:'Moonveil rune'},
 {id:'dragonreach',name:"Dragon’s Reach",ground:'#646553',light:'#89915d',rock:'#655767',water:'#587f8c',feature:'Dragon sanctuary',reward:'Sanctuary crest'},
] as const
export type RegionId=typeof regions[number]['id']
export const regionById=(id:unknown)=>regions.find(r=>r.id===id)
export const trailEntry={x:640,y:979}, trailGate={x:640,y:1006}, trailSite={x:640,y:540}
const bridgeY=540
function stream(y:number,i=0){
 const center=[853,930,884,1000,1090,815,902][i]
 return Math.round((center+Math.sin(y/(93+i*9)+i*.65)*(32+i*7))/8)*8
}
function riverWidth(i:number){return [30,21,33,24,49,26,33][i]}
function trail(x:number,y:number,i:number){
 return Math.abs(x-640)<16+Math.sin(y/47)*5||Math.abs(y-bridgeY)<15||
  (y<480&&x<620&&Math.abs(y-(245+i*20+Math.sin(x/95+i)*49))<9)
}
const landmark=(x:number,y:number)=>y<532&&Math.hypot(x-640,y-508)<44
export function outdoorsBlocked(x:number,y:number,id?:RegionId){
 const i=Math.max(0,regions.findIndex(r=>r.id===id))
 return x<12||y<12||x>REGION_W-12||y>REGION_H-12||
 (Math.abs(x-stream(y,i))<riverWidth(i)&&Math.abs(y-bridgeY)>18)||landmark(x,y)
}
function noise(x:number,y:number,i:number){return ((Math.imul(x+17,142867)^Math.imul(y+71,497481)^Math.imul(i+1,47567))>>>0)%997/997}
function pixel(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,color:string){c.fillStyle=color;c.fillRect(Math.floor(x),Math.floor(y),w,h)}
export function paintChunk(c:CanvasRenderingContext2D,id:RegionId,sx:number,sy:number){
 const region=regionById(id)!, i=regions.indexOf(region)
 const r=(x:number,y:number,w:number,h:number,color:string)=>{
  if(x+w<=sx||y+h<=sy||x>=sx+CHUNK||y>=sy+CHUNK)return
  pixel(c,x-sx,y-sy,w,h,color)
 }
 for(let y=sy;y<sy+CHUNK;y+=4)for(let x=sx;x<sx+CHUNK;x+=4){
  const v=noise(x,y,i), river=Math.abs(x-stream(y,i)), width=riverWidth(i)
  const path=trail(x,y,i)
  const high=Math.sin(x/100)+Math.cos(y/65)>1
  r(x,y,4,4,river<width?region.water:river<width+12?region.rock:path?(v>.3?'#b5a17b':'#9e8a69'):v>(high?.49:.83)?region.light:region.ground)
  if(river<width-5&&v>.87)r(x,y,7,1,'#91b9ae')
  if(!path&&river>width+14&&v>.94){r(x,y,1,3,region.rock);r(x+1,y,2,1,i===5?'#c994d7':'#c4b987')}
  if(path&&river<width+2)r(x,y,3,3,v>.45?'#ad7953':'#86634d')
 }
 for(let gy=Math.floor(sy/40)*40-32;gy<sy+CHUNK+34;gy+=40)for(let gx=Math.floor(sx/40)*40-32;gx<sx+CHUNK+34;gx+=40){
  const x=gx+noise(gx,gy,i)*20,y=gy+noise(gy,gx,i)*17
  if(Math.abs(x-640)<47||Math.abs(y-540)<37||Math.abs(x-stream(y,i))<riverWidth(i)+15||Math.hypot(x-640,y-508)<100||noise(gx,gy,i)<.27)continue
  r(x-11,y,25,4,region.rock)
  if(i===1||i===2||i===6){
   const h=10+Math.floor(noise(gx+4,gy,i)*19),w=9+Math.floor(noise(gx,gy+4,i)*11)
   for(let n=0;n<h;n++){
    const width=Math.round(w*(1-n/(h+5))),shift=Math.round((n/h-.3)*5)
    r(x-width+shift,y-n,width*2,1,region.rock)
    r(x-width+shift,y-n,Math.max(1,width*.75),1,n<h*.5?region.light:i===2?'#e0e8dc':'#aca097')
   }
   r(x+2,y-7,3,5,i===2?'#7d9495':'#6f6a61')
  }else if(i===3){
   for(let n=0;n<6;n++){r(x+n*3-10,y-9,1,11,'#645747');r(x+n*3-11,y-11,3,4,'#ded389')}
  }else{
   r(x-2,y-15,5,18,'#755c47')
   for(let n=0;n<23;n++){const s=Math.max(3,Math.floor(15-Math.abs(n-9)*1.03));r(x-s,y-9-n,s*2,1,n%5<2?region.light:region.rock)}
   r(x-8,y-24,5,3,i===5?'#b18bd4':region.light)
  }
 }
 // Unique central landmark silhouettes drawn across chunk seams.
 for(let y=458;y<542;y+=4)for(let x=592;x<688;x+=4){
  const a=Math.abs(x-640),v=noise(x,y,i)
  const mask=i===0?a+Math.abs(y-498)<60:i===1?a<(y-438)*.63:i===2?a<75-Math.abs(y-508):i===3?a<43&&y>477:i===4?Math.hypot(a,(y-499)*1.4)<46:i===5?a<40&&(Math.floor(x/12+y/20)%3!==0||y>518):a<(y-443)*.65
  if(mask)r(x,y,4,4,v>.65?region.light:region.rock)
 }
 for(const x of [610,670])for(let y=471;y<531;y+=5){
  r(x,y,5,4,i===6?'#b19397':region.rock);r(x+4,y,2,4,'#493f50')
 }
 r(632,517,16,18,'#504459');r(635,519,10,15,i===6?'#dfad79':'#9f825d')
 if(i===6){
  // A stone sanctuary with two paved gathering courts.
  r(575,480,130,57,'#514957');r(579,484,122,50,'#968782')
  for(let y=486;y<534;y+=5)for(let x=581;x<700;x+=8){
   const n=(x+y)%3;r(x,y,7,4,['#b7a495','#a99788','#bcaa9b'][n]);r(x,y,7,1,'#d0bd9f')
  }
  for(const x of [577,685]){
   r(x,465,18,53,'#5b5067');r(x+2,466,8,48,'#a692a7')
   for(let y=470;y<513;y+=7)r(x+3,y,13,1,'#c1afaa')
   r(x-2,463,22,5,'#6a6075');r(x+2,460,14,3,'#a89aa8')
   r(x+7,475,9,22,'#6b547e');r(x+8,477,7,13,'#a280b0');r(x+10,480,3,5,'#f0cf88')
  }
  for(let n=0;n<23;n++){
   const run=Math.round(Math.sqrt(Math.max(0,1-((n-11)/12)**2))*28)
   r(640-run,494+n,run*2,1,n<4?'#f6d596':n<13?'#825e61':'#624e5d')
  }
  for(const x of [628,639,650]){
   r(x-3,494,7,9,'#463d4f');r(x-2,492,5,10,x===639?'#bf91c3':'#c1c19c');r(x-1,493,2,3,'#f4d7be')
  }
  for(const x of [583,695]){r(x,525,6,11,'#685054');r(x-1,522,8,5,'#e6bc70');r(x+2,520,2,5,'#fff0ab')}
 }
 for(const g of [trailGate,trailSite]){r(g.x-15,g.y-5,31,6,'#644a41');r(g.x-13,g.y-5,27,1,'#e1bb83');r(g.x-10,g.y,2,6,'#795947');r(g.x+10,g.y,2,6,'#795947')}
}
export function paintDragon(c:CanvasRenderingContext2D,x:number,y:number,frame:number,stage=0,kind=0){
 const colors=[['#304f47','#579a6e','#a9cf77'],['#703f4a','#c66d56','#ffd178'],['#304f72','#5b87b8','#a0d8ca'],['#435a7a','#9abbd0','#e3ebda'],['#584675','#9875b1','#e8addb'],['#725740','#c6a154','#ffe19c'],['#3f4069','#796ba0','#d3bde0']][kind]
 const r=(dx:number,dy:number,w:number,h:number,col:string)=>pixel(c,x+dx,y+dy,w,h,col)
 const bob=frame%2,grow=stage*2
 const wingTop=frame?(-22-grow):(-16-grow)
 r(-12,0,26,2,'#393c39')
 for(let n=0;n<9;n++){
  const j=-7-n,k=-6+Math.floor(n/3)
  r(j,k,5,3,colors[0]);r(j,k,3,1,colors[1])
 }
 r(-10,-11,20,11,colors[0]);r(-8,-12,18,10,colors[1]);r(-5,-5,12,4,colors[2])
 for(let dy=wingTop;dy<-8;dy++){
  const reach=Math.max(1,Math.floor((-dy-8)/2)+stage)
  r(-9-reach,dy,reach+7,1,colors[0]);r(-8-reach,dy+1,reach+3,1,colors[2])
 }
 r(5,-17-bob,10,11,colors[0]);r(6,-17-bob,9,9,colors[1])
 r(6,-20-bob,2,4,colors[2]);r(11,-19-bob,2,3,colors[2])
 r(11,-15-bob,2,2,'#fff3c1');r(14,-11-bob,4,3,colors[1]);r(15,-10-bob,2,1,colors[0])
 r(-7,-2,4,3,colors[0]);r(6,-2,4,3,colors[0]);r(-6,0,3,1,colors[2]);r(7,0,3,1,colors[2])
}
