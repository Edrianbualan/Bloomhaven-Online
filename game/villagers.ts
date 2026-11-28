import {blocked} from './world'

export const villagers=[
 {name:'Mara · Farmer',role:'Tends the fields near Tala Cottage.',home:[415,257],work:[421,317],outfit:0},
 {name:'Ivo · Blacksmith',role:'Repairs village tools at the Ironleaf Smithy.',home:[260,312],work:[203,294],outfit:2},
 {name:'Amihan · Merchant',role:'Trades alongside Lina on market days.',home:[489,263],work:[542,319],outfit:1},
 {name:'Sela · Builder',role:'Maintains the road to the castle.',home:[544,522],work:[247,430],outfit:3},
] as const
export const gameMinute=(ms:number)=>((Math.floor(ms/4000)*5)%1440)
type Point={x:number;y:number}
export function villageRoute(from:readonly number[],to:readonly number[]):Point[]{
 const start={x:Math.round(from[0]/4)*4,y:Math.round(from[1]/4)*4},goal={x:Math.round(to[0]/4)*4,y:Math.round(to[1]/4)*4}
 const key=(x:number,y:number)=>x+y*1024
 const queue=[start],parent=new Map<number,Point|null>([[key(start.x,start.y),null]])
 let reached:Point|undefined
 for(let i=0;i<queue.length;i++){
  const p=queue[i]
  if(Math.hypot(p.x-goal.x,p.y-goal.y)<=5&&!blocked(p.x,p.y)){reached=p;break}
  for(const [dx,dy] of [[4,0],[-4,0],[0,4],[0,-4]]){
   const x=p.x+dx,y=p.y+dy,k=key(x,y)
   if(parent.has(k)||blocked(x,y)||blocked(x-dx/2,y-dy/2))continue
   parent.set(k,p);queue.push({x,y})
  }
 }
 if(!reached)return [start]
 const result=[]
 for(let p:Point|null=reached;p;p=parent.get(key(p.x,p.y))??null)result.push(p)
 return result.reverse()
}
export function routine(minute:number,offset:number,route:Point[]){
 const day=(minute+offset+1440)%1440
 if(day<330||day>=1170)return null
 const walking=day<465||day>=1035,returning=day>=1035
 const progress=day<465?(day-330)/135:returning?1-(day-1035)/135:1
 const at=Math.min(route.length-1,Math.max(0,progress*(route.length-1)))
 const a=route[Math.floor(at)],b=route[Math.min(route.length-1,Math.floor(at)+1)]
 const move=at%1,dx=(b.x-a.x)*(returning?-1:1),dy=(b.y-a.y)*(returning?-1:1)
 return {x:a.x+(b.x-a.x)*move,y:a.y+(b.y-a.y)*move,dir:dx?(dx<0?1:3):(dy<0?0:2),walking}
}
