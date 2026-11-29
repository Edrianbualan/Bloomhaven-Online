import {box as rect} from './world'
export const room={w:240,h:176}
export const door={x:399,y:255}
export const inside={x:120,y:144}
export type Place={name:string;x:number;y:number}
const fixtures=[
 {name:'Bed',x:34,y:42,w:32,h:43},
 {name:'Wardrobe',x:77,y:40,w:29,h:28},
 {name:'Bookshelf',x:115,y:40,w:32,h:25},
 {name:'Kitchen',x:158,y:41,w:45,h:26},
 {name:'Cupboard',x:202,y:38,w:22,h:29},
 {name:'Storage chest',x:182,y:101,w:33,h:20},
 {name:'Dining table',x:89,y:92,w:45,h:24},
]
export function roomBlocked(x:number,y:number){
 return x<17||x>223||y<41||y>155||fixtures.some(p=>x>p.x-3&&x<p.x+p.w+3&&y>p.y+p.h*.28&&y<p.y+p.h+3)
}
export const roomPlaces:Place[]=[
 ...fixtures.map(p=>({name:p.name,x:p.x+p.w/2,y:p.y+p.h})),
 {name:'House plans',x:145,y:148},
 {name:'Exit',x:120,y:150},
]
const wood=['#644238','#875847','#ad7354','#cb9265','#e0ab76']
function outline(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,fill:string){
 rect(c,x,y,w,h,'#513834');rect(c,x+2,y+2,w-4,h-4,fill)
}
export function drawRoom(c:CanvasRenderingContext2D){
 rect(c,0,0,240,176,'#2d3834')
 rect(c,12,14,216,149,'#674438')
 for(let y=39;y<155;y+=6)for(let start=16-(y%4)*5;start<224;start+=27){
  const x=Math.max(16,start)
  const w=Math.min(start+26,224)-x
  const i=Math.floor((x*11+y*7)%3)
  rect(c,x,y,w,5,wood[2+i]);rect(c,x+2,y+1,Math.min(9,w-2),1,wood[3+i%2])
  if(w>15)rect(c,x+13,y+3,5,1,wood[1+i%2])
 }
 for(let x=14;x<227;x+=4){rect(c,x,19,3,17,x%3?'#dfb689':'#d7ae82')}
 rect(c,12,14,216,3,'#a07151');rect(c,12,35,216,4,'#8b5b43')
 for(const x of [25,139,179]){
  outline(c,x,19,19,15,'#4d7e78');rect(c,x+3,21,7,10,'#8cc1a5')
  rect(c,x+8,21,2,11,'#e5bf90');rect(c,x+2,26,15,1,'#b08865')
 }
 for(const [x,y,w,h] of [[28,87,45,29],[78,84,65,48],[111,147,18,11]]){
  outline(c,x,y,w,h,'#9e595a');rect(c,x+3,y+3,w-6,h-6,'#c47769')
  for(let j=4;j<w-3;j+=5){rect(c,x+j,y+3,2,2,'#f3c18a');rect(c,x+j,y+h-5,2,2,'#f3c18a')}
  for(let j=8;j<w-7;j+=10)for(let k=8;k<h-7;k+=10){rect(c,x+j,y+k,5,1,'#a96060');rect(c,x+j+2,y+k-2,1,5,'#a96060')}
 }
 for(const p of fixtures){
  const {name,x,y,w,h}=p
  rect(c,x+2,y+h-3,w+2,7,'#996747')
  outline(c,x,y,w,h,wood[2])
  rect(c,x+2,y+2,w-4,2,wood[4])
  if(name==='Bed'){
   outline(c,x+3,y+6,w-6,h-11,'#f5deb0')
   outline(c,x+8,y+9,w-16,8,'#fff0cb')
   rect(c,x+5,y+20,w-10,h-25,'#477972')
   rect(c,x+6,y+21,w-12,2,'#9fc9a0')
   for(let j=7;j<w-5;j+=5)rect(c,x+j,y+h-10,2,3,'#9fc9a0')
  }else if(name==='Bookshelf'){
   for(const row of [5,14])for(let j=3;j<w-3;j+=4)rect(c,x+j,y+row,3,7,['#de9b6f','#557d75','#b06b6d'][j%3])
   rect(c,x+2,y+13,w-4,2,wood[0])
  }else if(name==='Kitchen'){
   rect(c,x+2,y+5,w-4,9,'#c6aa89')
   outline(c,x+4,y+5,15,9,'#527f7e');rect(c,x+10,y+4,2,4,'#d6cbad')
   outline(c,x+25,y+5,16,13,'#666360')
   for(const dx of [28,34]){rect(c,x+dx,y+8,4,4,'#353d3b');rect(c,x+dx+1,y+9,2,2,'#9a8773')}
  }else if(name==='Dining table'){
   for(let j=4;j<h-1;j+=4)rect(c,x+2,y+j,w-4,1,wood[1])
   rect(c,x+13,y+3,18,17,'#e1b77f');rect(c,x+15,y+5,14,13,'#b16467')
   outline(c,x+18,y+7,8,7,'#ecdbac')
   for(const dx of [-7,w+1])outline(c,x+dx,y+6,6,13,'#ad7354')
  }else{
   rect(c,x+3,y+10,w-6,2,wood[0]);rect(c,x+w/2-2,y+9,4,4,'#f4cc7c')
   for(let j=4;j<w-3;j+=5)rect(c,x+j,y+3,1,5,wood[3])
  }
 }
 for(const [x,y] of [[20,77],[217,87],[65,139],[204,139]]){
  outline(c,x-4,y,9,7,'#b56a54');rect(c,x-1,y-7,2,8,'#47704e')
  rect(c,x-4,y-7,4,3,'#7d9956');rect(c,x+1,y-5,4,3,'#507d57')
 }
 for(const x of [18,217]){
  for(let i=12;i>2;i-=2){c.globalAlpha=.055;rect(c,x-i,29-i,i*2,i*2,'#ffcb75')}
  c.globalAlpha=1;outline(c,x-3,26,7,8,'#ffcb75');rect(c,x,28,1,3,'#fff0b1')
 }
 rect(c,12,155,98,7,'#754d3d');rect(c,130,155,98,7,'#754d3d')
 outline(c,110,155,20,8,'#be885b')
}

export function houseFinish(c:CanvasRenderingContext2D,tier:number){
 if(tier<2)return
 const fabric=['#bd765d','#5f9185','#9f6888','#b78b55'][tier-2]
 const edge=['#efb38c','#b8d2b4','#caa5d5','#f5d28d'][tier-2]
 for(const x of [21,109,192]){
  rect(c,x,23,13,14,'#553d39');rect(c,x+1,24,11,11,fabric);rect(c,x+4,27,5,5,edge);rect(c,x+6,28,1,3,'#72504b')
 }
 if(tier>=3){for(const x of [62,166]){
  rect(c,x,132,14,9,'#715551');rect(c,x,132,14,5,'#aaa69d')
  rect(c,x+2,133,10,1,edge);rect(c,x+2,140,2,3,'#654741');rect(c,x+10,140,2,3,'#654741')
 }}
 if(tier>=4){rect(c,133,143,27,11,'#553f3d');rect(c,134,144,25,9,fabric);for(let x=136;x<159;x+=4)rect(c,x,149,2,2,edge)}
 if(tier===5){for(const x of [11,219]){rect(c,x,52,9,24,'#68565b');rect(c,x+1,54,7,20,'#a59aa1');rect(c,x+2,56,2,14,edge)}}
}
export function drawPlans(c:CanvasRenderingContext2D){
 rect(c,140,141,11,8,'#795341');rect(c,141,141,9,5,'#eed4a1');rect(c,143,142,5,1,'#a78872');rect(c,143,144,4,1,'#a78872')
}
export type HouseFurniture='settee'|'hearth'|'wallmap'|'starLamp'
export const furnitureCatalog:{id:HouseFurniture;name:string;unlock:number}[]=[
 {id:'settee',name:'River velvet settee',unlock:2},{id:'hearth',name:'Copper hearth',unlock:3},
 {id:'wallmap',name:'Traveler’s wall map',unlock:4},{id:'starLamp',name:'Star glass lantern',unlock:5},
]
export function drawFurniture(c:CanvasRenderingContext2D,items:readonly string[]){
 if(items.includes('settee')){rect(c,26,124,38,12,'#533b3d');rect(c,28,122,34,10,'#a96669');rect(c,31,124,12,6,'#cf8b7c');rect(c,45,124,14,6,'#ba7475');rect(c,29,135,3,4,'#775044');rect(c,58,135,3,4,'#775044')}
 if(items.includes('hearth')){rect(c,164,75,35,26,'#4f3b3c');rect(c,166,77,31,23,'#ae7655');rect(c,170,83,23,17,'#563f3d');rect(c,173,88,3,8,'#ef9b4e');rect(c,179,84,5,12,'#ffd071');rect(c,186,90,3,6,'#e27c4d');rect(c,162,101,39,3,'#d7ad78')}
 if(items.includes('wallmap')){rect(c,82,17,49,19,'#60433b');rect(c,84,19,45,15,'#dec394');for(let x=88;x<127;x+=8){rect(c,x,21,2,10,'#71836a');rect(c,x+2,23,3,3,'#b37355')}rect(c,102,19,2,15,'#ab754f')}
 if(items.includes('starLamp')){rect(c,205,75,3,37,'#705443');rect(c,201,70,11,10,'#f0c878');rect(c,203,72,7,6,'#fff1ae');rect(c,202,108,9,3,'#765440');rect(c,197,80,19,1,'#d6aa70')}
}
