import {keep,market,marketStall,royalGarden} from './medieval'
export const W=896,H=640,T=16
export const garden={x:352,y:336,w:8,h:6}
export const spawn={x:421,y:444}
export const lina={x:543,y:297}
export const sign={x:735,y:335}
const rng=(a:number)=>{let x=a;return()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296}}
const rand=rng(91)
export type Rect={x:number;y:number;w:number;h:number}
export const buildings=[
 {x:399,y:242,w:112,h:87,palette:0,name:'Tala Cottage'},
 {x:548,y:273,w:84,h:66,palette:1,name:'Lina’s Seeds'},
 {x:781,y:258,w:97,h:74,palette:2,name:'Silong Hall'},
 {x:203,y:279,w:84,h:68,palette:3,name:'Ironleaf Smithy'},
 {x:324,y:281,w:67,h:58,palette:1,name:'Hearth Bakery'},
 {x:492,y:245,w:73,h:66,palette:2,name:'Lantern Tavern'},
 {x:542,y:498,w:74,h:63,palette:3,name:'Riverside Shed'},
 {x:757,y:467,w:87,h:70,palette:0,name:'Orchid House'},
 {x:275,y:499,w:79,h:70,palette:1,name:'Harvest Barn'},
]
export const shore=(y:number)=>657+Math.round((Math.sin(y/46)*18+Math.sin(y/89)*24)/4)*4
export const riverWidth=(y:number)=>56+Math.round(Math.sin(y/71)*3)*4
export const bridges=[308,510]
const pathLines=[
 [[0,314],[235,314],[296,303],[469,307],[620,308],[895,308]],
 [[418,251],[418,306],[419,432],[430,505],[484,546],[895,546]],
 [[292,313],[290,381],[302,470],[275,522],[128,540],[0,540]],
 [[543,290],[544,351],[527,411],[532,497],[586,510],[895,510]],
 [[759,309],[766,370],[753,459],[779,503],[785,640]],
 [[417,442],[354,447],[305,471]],
 [[415,306],[420,0]],
 [[292,382],[283,421],[240,421]],
 [[543,354],[578,354],[611,370]],
]
function pathAt(x:number,y:number){
 return pathLines.some(line=>line.slice(1).some(([bx,by],i)=>{
  const [ax,ay]=line[i],dx=bx-ax,dy=by-ay
  const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)))
  return (x-ax-t*dx)**2+(y-ay-t*dy)**2<(12+Math.sin((x+y)/9)*2)**2
 }))
}
const onBridge=(y:number)=>bridges.some(b=>Math.abs(b-y)<12)
const water=(x:number,y:number)=>x>=shore(y)&&x<shore(y)+riverWidth(y)
const fence:Rect[]=[
 {x:342,y:324,w:57,h:5},{x:437,y:324,w:51,h:5},
 {x:342,y:324,w:5,h:118},{x:485,y:324,w:5,h:118},
 {x:342,y:438,w:61,h:5},{x:435,y:438,w:55,h:5},
]
type Tree={x:number;y:number;kind:number;size:number;seed:number}
const trees:Tree[]=[]
for(let i=0;i<1150 && trees.length<225;i++){
 const x=10+Math.floor(rand()*(W-20)),y=16+Math.floor(rand()*(H-30))
 if(pathAt(x,y)||pathAt(x,y-11)||water(x-13,y)||water(x+13,y)||Math.abs(x-shore(y))<10)continue
 if(x>328&&x<500&&y>301&&y<459)continue
 if(Math.abs(x-keep.x)<83&&y>keep.y-123&&y<keep.y+20)continue
 if(Math.hypot(x-royalGarden.x,y-royalGarden.y)<36||Math.abs(x-market.x)<29&&Math.abs(y-market.y)<25)continue
 if(Math.hypot(x-lina.x,y-lina.y)<30||Math.hypot(x-sign.x,y-sign.y)<23)continue
 if(buildings.some(b=>Math.abs(b.x-x)<b.w/2+16&&y>b.y-b.h-4&&y<b.y+17))continue
 if(trees.some(t=>Math.hypot(t.x-x,(t.y-y)*1.12)<24))continue
 const kind=rand()<.20?3:rand()<.30?2:rand()<.43?1:0
 trees.push({x,y,kind,size:15+Math.floor(rand()*7),seed:i+20})
}
const props=[{x:508,y:318,type:0},{x:323,y:311,type:0},{x:723,y:303,type:0},{x:531,y:423,type:0},{x:454,y:259,type:1},{x:460,y:260,type:1},{x:575,y:277,type:1},{x:382,y:320,type:2},{x:458,y:319,type:2},{x:564,y:299,type:2},{x:514,y:389,type:3},{x:735,y:335,type:4},{x:313,y:419,type:1},{x:453,y:459,type:2}]
export function blocked(x:number,y:number){
 if(x<7||x>W-7||y<8||y>H-6)return true
 if(water(x,y)&&!onBridge(y))return true
 if(Math.abs(x-keep.x)<76&&y>keep.y-55&&y<keep.y+3)return true
 if(Math.abs(x-market.x)<22&&y>market.y-9&&y<market.y+2)return true
 if(buildings.some(b=>Math.abs(x-b.x)<b.w/2-6&&y>b.y-b.h*.47&&y<b.y+2))return true
 if(trees.some(t=>Math.abs(t.x-x)<6&&Math.abs(t.y-y+2)<6))return true
 return fence.some(f=>x>f.x-2&&x<f.x+f.w+2&&y>f.y-2&&y<f.y+f.h+2)||
 props.some(p=>Math.hypot(x-p.x,y-p.y)<5)
}
export const box=(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,color:string)=>{
 c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))
}
function oval(c:CanvasRenderingContext2D,x:number,y:number,rx:number,ry:number,color:string){
 for(let row=-ry;row<=ry;row++){
  const span=Math.floor(rx*Math.sqrt(Math.max(0,1-(row/ry)**2)))
  box(c,x-span,y+row,span*2+1,1,color)
 }
}
function poly(c:CanvasRenderingContext2D,points:number[][],color:string){
 const lo=Math.min(...points.map(p=>p[1])),hi=Math.max(...points.map(p=>p[1]))
 for(let y=lo;y<hi;y++){
  const cross:number[]=[]
  points.forEach(([a,b],i)=>{const [d,e]=points[(i+1)%points.length];if((b<=y&&y<e)||(e<=y&&y<b))cross.push(a+(d-a)*(y-b)/(e-b))})
  cross.sort((a,b)=>a-b)
  for(let i=0;i+1<cross.length;i+=2)box(c,cross[i],y,Math.max(1,cross[i+1]-cross[i]),1,color)
 }
}
const grass=['#628f49','#65964a','#67964a','#6b994d','#6c994b','#729d4e']
const dirt=['#c29362','#ca9d6c','#d1a676','#d3a976','#c99b65']
export function ground(c:CanvasRenderingContext2D){
 const r=rng(827)
 for(let y=0;y<H;y+=2)for(let x=0;x<W;x+=2){
  const a=r(),b=r(),s=shore(y),edge=s+riverWidth(y)
  let col=grass[Math.min(5,Math.floor(a*3+(1+Math.sin(x/67)*Math.cos(y/48))*1.4))]
  if(pathAt(x,y))col=dirt[Math.floor(a*dirt.length)]
  if(x>=s-5&&x<edge+5){
   col=x<s-2||x>=edge+2?(a>.6?'#b59164':'#796848'):x<s||x>=edge?(a>.55?'#83d1c6':'#407e76'):x<s+7||x>edge-8?'#419b9b':b>.75?'#388e9e':a>.45?'#328692':'#358a96'
  }
  box(c,x,y,2,2,col)
 }
 for(let i=0;i<6400;i++){
  const x=Math.floor(r()*W),y=Math.floor(r()*H)
  if(water(x,y)){
   if(r()>.83){box(c,x,y,2+r()*8,1,'#55a9ad');if(r()>.75)box(c,x+3,y+2,3,1,'#6bb9ba')}
  }else if(pathAt(x,y)){
   if(r()>.72){const n=2+Math.floor(r()*6);oval(c,x,y,n,2,'#ad825c');box(c,x-n+1,y-2,n*1.5,2,'#e0b985')}
  }else{
   const a=r()
   if(a>.48){box(c,x,y,2,2,'#507c42');box(c,x+2,y-2,1,3,'#93b757')}
   if(a>.91){box(c,x,y-3,1,4,'#477842');const f=['#f3e5ad','#f6b180','#d897b7','#c2a8e4'][Math.floor(r()*4)];box(c,x-1,y-4,3,2,f);box(c,x,y-5,1,4,f);box(c,x,y-4,1,1,'#f6c966')}
  }
 }
 for(const y of bridges){
  const x=shore(y)-14,w=riverWidth(y)+29
  box(c,x,y-13,w,29,'#513d35')
  for(let j=0;j<w;j+=5){box(c,x+j,y-11,4,24,j%3?'#af754d':'#bd8456');box(c,x+j,y-10,1,21,'#d8a26b');box(c,x+j,y+8,4,1,'#986342')}
  for(const rail of [-13,11]){
   box(c,x-1,y+rail,w+2,4,'#704934');box(c,x,y+rail,w,1,'#e3aa71')
   for(let j=1;j<w;j+=13){box(c,x+j,y+rail-3,4,8,'#583d31');box(c,x+j,y+rail-3,3,2,'#f1c288')}
  }
 }
 for(const f of fence){
  box(c,f.x,f.y+3,f.w+2,f.h+1,'#4d7841')
  box(c,f.x,f.y-2,f.w,f.h,'#6c4933')
  box(c,f.x+1,f.y-2,f.w-1,2,'#d5a06b')
  if(f.h>7)for(let j=0;j<f.h;j+=10){box(c,f.x-1,f.y+j-4,7,7,'#765034');box(c,f.x,f.y+j-4,4,2,'#eabb7c')}
  else for(let j=0;j<f.w;j+=10){box(c,f.x+j,f.y-5,4,11,'#744a34');box(c,f.x+j,f.y-5,3,3,'#eabb7c')}
 }
}
function tree(c:CanvasRenderingContext2D,t:Tree){
 const {x,y,size:s,kind}=t,r=rng(t.seed)
 oval(c,x+3,y,s-2,5,'#4c7743')
 poly(c,[[x-7,y],[x-3,y-6],[x-3,y-s],[x+3,y-s],[x+4,y-6],[x+7,y]],'#594832')
 box(c,x-2,y-15,3,13,'#a77a4c')
 if(kind===3){
  for(let j=0;j<6;j++){
   const a=j*Math.PI/3,dx=Math.cos(a),dy=Math.sin(a)*.65
   const pts=[[x,y-25],[x+dx*10-dy*6,y-30+dy*9],[x+dx*21,y-24+dy*15],[x+dx*13+dy*5,y-23+dy*14]]
   poly(c,pts,'#315d43');poly(c,[pts[0],pts[1],[x+dx*18,y-25+dy*14]],j%2?'#6ea64f':'#8ab651')
  }
  box(c,x-4,y-26,7,4,'#97723e');return
 }
 const p=[['#295945','#36714b','#49834e','#619957','#83ad58'],['#315845','#436c4b','#637f51','#8f9a55','#afad62'],['#55504c','#805b65','#a4717a','#c88e91','#e6aaa4']][kind]
 const cy=y-s-9
 oval(c,x,cy,s,s-3,p[0])
 for(let layer=0;layer<5;layer++){
  for(let j=0;j<27;j++){
   const dx=(r()*2-1)*(s-3),dy=(r()*2-1)*(s-6)
   if(dx*dx/(s*s)+dy*dy/((s-3)*(s-3))>.80||dy>9-layer*3)continue
   oval(c,x+dx,cy+dy,2+Math.floor(r()*4),1+Math.floor(r()*3),p[layer])
  }
 }
 if(kind===1)for(let j=0;j<6;j++){
  const a=x+(r()-.5)*s*1.5,b=cy+(r()-.2)*s
  box(c,a,b,3,3,'#a05243');box(c,a,b,2,2,'#ef9360')
 }
}
function window(c:CanvasRenderingContext2D,x:number,y:number,w=12,h=11){
 box(c,x-2,y-2,w+4,h+4,'#523c35');box(c,x,y,w,h,'#dbaf6e')
 box(c,x+1,y+1,w-2,h-2,'#395b64');box(c,x+2,y+2,w-5,h-5,'#77b2aa')
 box(c,x+w/2,y,1,h,'#eac07d');box(c,x,y+h/2,w,1,'#b88a57')
 box(c,x-2,y+h,w+4,2,'#e0a86e')
}
function house(c:CanvasRenderingContext2D,b:typeof buildings[number]){
 const {x,y,w,h,palette}=b,l=x-w/2,t=y-h
 const roof=[['#263f4d','#335d66','#41757a','#5b8e87'],['#573d49','#915349','#b37053','#d49360'],['#443951','#6b5b78','#86728b','#aa8e9d'],['#4b493b','#80714d','#a28d57','#c6ab65']][palette]
 const r=rng(551+x)
 oval(c,x+7,y-2,Math.floor(w/2),8,'#4e7640')
 box(c,l+6,y-38,w-12,37,'#573e34')
 for(let j=0;j<8;j++){
  box(c,l+9,y-35+j*4,w-18,3,['#c9a36f','#bf9464','#d9b683','#b9895c'][Math.floor(r()*4)])
  box(c,l+11+r()*(w-31),y-34+j*4,5+r()*8,1,'#e1bd8b')
 }
 for(const a of [l+9,l+w-12]){box(c,a,y-37,4,35,'#79563e');box(c,a,y-33,1,28,'#edcb8c')}
 const pts=[[l-3,y-33],[l+5,t+20],[x,t],[l+w-8,t+15],[l+w+2,y-36],[l+w-1,y-32]]
 poly(c,pts,roof[0])
 c.save();c.beginPath();pts.forEach(([px,py],i)=>i?c.lineTo(px,py):c.moveTo(px,py));c.closePath();c.clip()
 for(let yy=t+2;yy<y-34;yy+=5)for(let xx=l;xx<l+w+4;xx+=7){
  const j=xx+(yy%2?3:0)
  box(c,j,yy,6,4,roof[xx<x?2:1]);box(c,j,yy,4,1,roof[xx<x?3:2])
  if(r()>.75)box(c,j+1,yy+1,2,1,roof[xx<x?3:2])
 }
 c.restore()
 box(c,l+3,y-36,w-7,3,roof[0]);box(c,l+4,y-36,w-9,1,roof[3])
 const g=x+(palette===1?-15:0)
 poly(c,[[g-23,y-32],[g,y-58],[g+24,y-32]],'#583f39')
 poly(c,[[g-18,y-33],[g,y-54],[g+18,y-33]],'#d1a477')
 for(let j=0;j<6;j++)box(c,g-11+j*4,y-36,1,5,'#a47856')
 window(c,g-4,y-47,8,7)
 box(c,g-9,y-29,18,28,'#5c3b31');box(c,g-7,y-27,14,25,'#9c6446')
 for(let j=-5;j<7;j+=4)box(c,g+j,y-26,1,23,'#c68e60')
 box(c,g-5,y-24,10,7,'#416775');box(c,g-4,y-23,7,2,'#83b8ac');box(c,g+4,y-11,2,2,'#e6c375')
 window(c,l+16,y-28);window(c,l+w-30,y-28)
 for(const a of [l+14,l+w-32]){
  box(c,a,y-15,17,5,'#6f4736');box(c,a,y-15,17,1,'#d7a270')
  for(let j=1;j<16;j+=3){box(c,a+j,y-18,3,3,'#578450');box(c,a+j,y-19,2,2,j%2?'#f2c26f':'#ec9d9c')}
 }
 box(c,g-13,y-3,26,4,'#9d7758');box(c,g-11,y+1,22,2,'#d3ac80')
 if(palette===1){for(let j=0;j<6;j++){box(c,g-15+j*5,y-31,5,5,j%2?'#f4d497':'#b76b58');box(c,g-15+j*5,y-26,4,2,j%2?'#cba675':'#885149')}}
 if(palette===0){box(c,x+25,t+10,10,20,'#6b5651');box(c,x+27,t+11,7,17,'#a57c6a');box(c,x+23,t+7,14,5,'#584d49');box(c,x+24,t+7,12,1,'#cbac88')}
}
function prop(c:CanvasRenderingContext2D,p:typeof props[number]){
 const {x,y,type}=p
 oval(c,x,y,7,3,'#507444')
 if(type===0){
  box(c,x-2,y-29,4,29,'#533c35');box(c,x-1,y-29,1,27,'#c49360');box(c,x,y-28,9,2,'#916148')
  box(c,x+5,y-26,7,10,'#51443b');box(c,x+6,y-24,5,6,'#ffce76');box(c,x+7,y-23,2,4,'#fff1aa')
 }else if(type===1){
  oval(c,x,y-7,6,4,'#5e4134');box(c,x-6,y-7,13,7,'#815537');oval(c,x,y-8,5,3,'#d49e62')
  box(c,x-5,y-6,11,1,'#69534b');box(c,x-5,y-2,11,1,'#69534b');box(c,x-3,y-6,1,6,'#c18a54')
 }else if(type===2){
  box(c,x-5,y-6,11,6,'#aa6350');box(c,x-6,y-7,13,2,'#de9770')
  for(let j=-4;j<5;j+=3){box(c,x+j,y-11,3,5,'#4c7750');box(c,x+j,y-13-(j%2),2,3,j%2?'#edc37b':'#e28e9d')}
 }else if(type===3){
  oval(c,x,y-4,10,5,'#685945');oval(c,x,y-6,9,5,'#a59478');oval(c,x,y-7,6,3,'#406569')
  box(c,x-9,y-19,2,13,'#785737');box(c,x+8,y-19,2,13,'#785737')
  poly(c,[[x-13,y-17],[x,y-27],[x+13,y-17]],'#577f71');box(c,x-13,y-17,27,2,'#355c54')
 }else{
  box(c,x-1,y-15,3,15,'#714a33');box(c,x-11,y-17,22,8,'#68482e');box(c,x-10,y-16,20,5,'#c99b62')
  box(c,x-5,y-14,11,1,'#765338')
 }
}
export function scenery(){
 const items=[{x:market.x,y:market.y,draw:marketStall},...trees.map(t=>({x:t.x,y:t.y,draw:(c:CanvasRenderingContext2D)=>tree(c,t)})),
 ...buildings.map(b=>({x:b.x,y:b.y,draw:(c:CanvasRenderingContext2D)=>house(c,b)})),
 ...props.map(p=>({x:p.x,y:p.y,draw:(c:CanvasRenderingContext2D)=>prop(c,p)}))]
 return items.sort((a,b)=>a.y-b.y)
}
export function farmer(c:CanvasRenderingContext2D,x:number,y:number,dir:number,step:number,npc=false,action=0,outfit=0){
 const bob=step?Math.abs(step)%2:0
 oval(c,x,y,7,3,'#496841')
 const [color,light]=(npc?[['#b85d68','#ed9293']]:[['#488a83','#79b9a1'],['#a45373','#e789a0'],['#525f91','#9fa8de'],['#ab7741','#e5be6f']])[npc?0:outfit]??['#488a83','#79b9a1']
 const a=y-bob
 box(c,x-4,a-5,3,5-(step>0?2:0),'#342f35');box(c,x+1,a-5+(step<0?-2:0),3,5,'#342f35')
 box(c,x-5,a-2-(step>0?2:0),4,2,'#624637');box(c,x+1,a-2-(step<0?2:0),4,2,'#624637')
 box(c,x-6,a-12,12,8,'#34464c');box(c,x-5,a-11,10,6,color)
 box(c,x-3,a-11,4,4,light);box(c,x-5,a-6,10,1,'#e5b66c')
 box(c,x-7+(action?2:0),a-10,2,4,'#d89a71');box(c,x+5+(action?2:0),a-10,2,4,'#e6ac83')
 box(c,x-5,a-21,10,10,'#4c393b');box(c,x-4,a-18,8,6,dir===0?'#755043':'#edb38a')
 if(dir!==0){box(c,x+(dir===3?2:-3),a-16,1,2,'#49363b');if(dir===2)box(c,x+2,a-16,1,2,'#49363b')}
 box(c,x-8,a-21,16,3,'#654a3a');box(c,x-7,a-22,14,3,npc?'#d18178':'#dcb879')
 box(c,x-5,a-25,10,4,npc?'#a76067':'#b98c56');box(c,x-4,a-25,7,2,npc?'#ed9f99':'#f3d592')
 box(c,x-5,a-22,10,1,npc?'#6c4658':'#4d756d')
 if(action){box(c,x+8,a-11,2,6,'#9a6845');box(c,x+7,a-12,6,2,'#d0e0d1')}
}


export function cottageFinish(c:CanvasRenderingContext2D,tier:number){
 const [x,y]=[399,242],tone=['#a15f5b','#68798b','#70547c','#394d68'][tier-2]
 if(!tone)return
 for(const offset of [-1,1]){
  const a=x+offset*(46+tier*2)-6
  box(c,a,y-55-tier*3,14,54+tier*3,'#4e4344')
  for(let k=0;k<10;k++){box(c,a+1+(k%2),y-k*5-6,12-(k%2),4,tone);box(c,a+1,y-k*5-6,9,1,'#bab093')}
  box(c,a-2,y-58-tier*3,18,6,tone);box(c,a+2,y-35,9,17,'#e2ae67');box(c,a+4,y-32,4,5,'#77828b')
  if(tier>=4){for(let k=0;k<3;k++)box(c,a-1+k*6,y-62-tier*3,4,6,tone)}
 }
 if(tier>=3){box(c,x-14,y-37,28,2,'#aa916d');box(c,x-14,y-36,4,19,tone);box(c,x+10,y-36,4,19,tone)}
}
