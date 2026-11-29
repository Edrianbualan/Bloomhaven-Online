export const keep={x:241,y:410}
export const market={x:595,y:295}
export const royalGarden={x:577,y:363}
export const castleRoom={w:400,h:248}
export const castleEntry={x:144,y:218}
export const castleExit={x:144,y:231}
export const hallFixtures=[
 {name:'Throne of Tala',x:144,y:58,w:37,h:29},
 {name:'Royal library',x:70,y:74,w:53,h:18},
 {name:'Royal gallery',x:215,y:74,w:53,h:18},
 {name:'Council table',x:221,y:130,w:57,h:26},
 {name:'Royal pantry',x:324,y:85,w:60,h:26},
 {name:'Guest quarters',x:353,y:130,w:35,h:41},
 {name:'Dragon quarters',x:310,y:183,w:53,h:26},
]
export function castleBlocked(x:number,y:number){
 return x<24||x>376||y<41||y>237||(x>263&&x<284&&(y<102||y>155))||hallFixtures.some(p=>Math.abs(p.x-x)<p.w/2+2&&y>p.y-p.h+6&&y<p.y+3)
}
export function castleExterior(c:CanvasRenderingContext2D,level=0){
 const r=(x:number,y:number,w:number,h:number,fill:string)=>{c.fillStyle=fill;c.fillRect(x+keep.x,y+keep.y,w,h)}
 const stone=(x:number,y:number,w:number,h:number)=>{
  r(x-2,y-2,w+4,h+3,'#383a3c');r(x,y,w,h,'#646d6c')
  for(let j=1;j<h-3;j+=5)for(let k=1+(j%2)*3;k<w-3;k+=7){
   r(x+k,y+j,Math.min(6,w-k),4,['#89928a','#a1a99a','#768981'][(j+k)%3])
   r(x+k,y+j,Math.min(5,w-k),1,'#bec0a5')
  }
 }
 r(-56,-3,113,7,'#435a40')
 stone(-43,-54,86,53);stone(-18,-78,36,43)
 for(const x of [-55,34]){
  stone(x,-75,22,75)
  for(let j=0;j<3;j++){stone(x+j*8,-80,5,8)}
  r(x+9,-64,4,12,'#465761');r(x+10,-64,1,7,'#91ac9f')
 }
 for(let x=-32;x<34;x+=8)stone(x,-58,5,7)
 for(let x=-16;x<17;x+=8)stone(x,-82,5,7)
 r(-10,-22,20,22,'#3b3e44');r(-7,-26,14,8,'#3b3e44');r(-6,-23,12,21,'#82513f')
 for(let j=-5;j<6;j+=3)r(j,-21,1,18,'#bd8961')
 r(-14,0,28,3,'#b1a887');r(-11,3,22,2,'#cec29b')
 for(const x of [-34,24]){
  r(x,-43,10,24,'#513e4f');r(x+1,-42,8,20,'#aa5861');r(x+3,-39,4,8,'#efc67e')
 }
 r(0,-91,1,13,'#d3bd90');r(1,-90,14,6,'#b8686a');r(1,-90,12,2,'#df8d7a')
 if(level>=1)for(const x of [-48,40]){r(x,-6,8,28,'#795745');r(x+1,-5,6,24,'#d1a66a');r(x-2,-10,12,5,'#544247');r(x+1,-14,6,5,'#b96059');r(x+2,-25,1,12,'#604545');r(x+3,-24,8,4,'#c8a669')}
 if(level>=2)for(const x of [-30,22]){stone(x,-79,9,18);r(x-2,-82,13,5,'#45545c');r(x+2,-87,6,6,'#b85d58');r(x+4,-98,1,12,'#62433b')}
 if(level>=3)for(const x of [-57,43]){stone(x,-26,14,25);r(x-2,-32,18,6,'#566166');r(x+2,-39,10,8,'#718080');r(x+6,-53,1,15,'#62433b');r(x+7,-52,9,4,'#e0be7b')}
 if(level>=4)for(const x of [-9,22]){r(x,-67,17,23,'#364852');r(x+2,-65,13,2,'#8ea9a3');r(x+6,-63,2,18,'#5e7b7b');r(x+11,-63,2,18,'#5e7b7b');r(x+3,-58,11,2,'#d9c397')}
 if(level>=5)for(const x of [-60,55]){r(x,-59,2,28,'#896c53');r(x-4,-62,10,8,'#d9bf8a');r(x-2,-60,6,4,'#f7dd9b');r(x-12,-50,26,1,'#d6b873');r(x-9,-46,20,1,'#f1d493')}
}
export function drawCastle(c:CanvasRenderingContext2D){
 const r=(x:number,y:number,w:number,h:number,fill:string)=>{c.fillStyle=fill;c.fillRect(x,y,w,h)}
 r(0,0,400,248,'#2e383d');r(18,12,360,229,'#57656b')
 r(265,19,18,84,'#454854');r(265,154,18,87,'#454854')
 for(let y=15;y<239;y+=7)for(let x=20+(y%2)*4;x<375;x+=10){
  r(x,y,Math.min(9,377-x),6,['#707f7f','#798785','#87908b'][(x+y)%3]);r(x,y,6,1,'#9da89b')
 }
 r(265,19,18,84,'#454854');r(265,154,18,87,'#454854')
 for(let k=0;k<15;k++){const y=23+k*5;r(268,y,13,2,'#707078');r(268,155+k*5,13,2,'#707078')}
 r(282,45,93,148,'#495f5e')
 for(let y=48;y<191;y+=7)for(let x=286;x<374;x+=10){r(x,y,8,5,'#64817d');r(x,y,7,1,'#95a293')}
 r(98,45,92,171,'#4f4d59');r(102,47,84,168,'#a06c65');r(110,49,68,164,'#905460')
 for(const x of [106,180])for(let y=52;y<211;y+=5)r(x,y,2,3,'#d6ae7c')
 for(const p of hallFixtures){
  const x=p.x-p.w/2,y=p.y-p.h
  r(x-2,y-2,p.w+4,p.h+4,'#4a3941');r(x,y,p.w,p.h,'#8b6554');r(x+3,y+2,p.w-6,2,'#c29c70')
  if(p.name==='Throne of Tala'){r(x+7,y+3,23,23,'#cbaa68');r(x+10,y+5,17,17,'#8b4b64');r(x+9,y+19,19,4,'#e3ae72')}
  else if(p.name==='Royal library'){for(let j=3;j<p.w-3;j+=5)r(x+j,y+4,3,11,['#8e5968','#d0a066','#6e9289'][j%3])}
  else if(p.name==='Royal gallery'){for(let j=5;j<p.w-5;j+=13){r(x+j,y+4,8,11,'#b5876d');r(x+j+2,y+6,4,6,'#e1c386')}}
  else{r(x+9,y+4,p.w-18,p.h-8,'#a25f62');for(let j=10;j<p.w-8;j+=8)r(x+j,y+8,4,4,'#e8cda2')}
 }
 for(const x of [38,87,197,245]){
  r(x,21,6,19,'#633f51');r(x-6,24,18,13,'#915765');r(x-2,26,10,6,'#e1b775')
 }
 for(const y of [84,133])for(const x of [27,258]){
  for(let n=14;n>3;n-=3){c.globalAlpha=.07;r(x-n,y-n,n*2,n*2,'#ffcf89')}
  c.globalAlpha=1;r(x-2,y-2,5,8,'#795551');r(x-1,y-4,3,5,'#f3c779')
 }
 r(130,231,28,9,'#b1a78d');r(132,234,24,3,'#d2b88a')
 r(263,104,24,47,'#929286');r(269,107,10,41,'#bab39f')
 for(const x of [291,369]){r(x,36,4,12,'#e9be78');r(x-1,47,6,3,'#855b50')}
}

export function marketStall(c:CanvasRenderingContext2D){
 const r=(x:number,y:number,w:number,h:number,fill:string)=>{c.fillStyle=fill;c.fillRect(market.x+x,market.y+y,w,h)}
 r(-26,-1,53,5,'#526d46')
 for(const x of [-19,17]){r(x,-28,3,30,'#664638');r(x+1,-27,1,26,'#bf9366')}
 r(-21,-8,43,10,'#604337');r(-20,-9,41,7,'#aa7957')
 r(-21,-12,43,4,'#d5a777')
 for(let i=0;i<7;i++){
  const shade=i%2?'#ead29e':'#be716c'
  r(-23+i*7,-28,7,9,shade);r(-23+i*7,-19,7,3,i%2?'#bb9b72':'#99585d')
  for(let j=0;j<2;j++)r(-17+i*5+j,-13-j,3,2,['#e9ae5e','#c67665','#84a467'][i%3])
 }
 r(-23,-29,49,2,'#e1b885')
}
