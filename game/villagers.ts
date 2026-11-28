import {blocked} from './world'

export const villagers=[
 {name:'Mara · Farmer',job:'Farmer',role:'Mara works the farmer shift and returns home at dusk.',home:[415,257],work:[421,317],outfit:0},
 {name:'Ivo · Blacksmith',job:'Blacksmith',role:'Ivo works the blacksmith shift and returns home at dusk.',home:[260,312],work:[203,294],outfit:1},
 {name:'Amihan · Merchant',job:'Merchant',role:'Amihan works the merchant shift and returns home at dusk.',home:[489,263],work:[542,319],outfit:2},
 {name:'Sela · Builder',job:'Builder',role:'Sela works the builder shift and returns home at dusk.',home:[544,522],work:[247,430],outfit:3},
 {name:'Tala · Farmer',job:'Farmer',role:'Tala works the farmer shift and returns home at dusk.',home:[396,270],work:[419,446],outfit:0},
 {name:'Jun · Farmer',job:'Farmer',role:'Jun works the farmer shift and returns home at dusk.',home:[434,271],work:[397,449],outfit:1},
 {name:'Rosa · Baker',job:'Baker',role:'Rosa works the baker shift and returns home at dusk.',home:[296,315],work:[323,300],outfit:2},
 {name:'Belen · Baker',job:'Baker',role:'Belen works the baker shift and returns home at dusk.',home:[285,319],work:[330,290],outfit:3},
 {name:'Tomas · Fisherman',job:'Fisherman',role:'Tomas works the fisherman shift and returns home at dusk.',home:[585,520],work:[625,508],outfit:0},
 {name:'Ruel · Fisherman',job:'Fisherman',role:'Ruel works the fisherman shift and returns home at dusk.',home:[595,303],work:[644,308],outfit:1},
 {name:'Agos · Fisherman',job:'Fisherman',role:'Agos works the fisherman shift and returns home at dusk.',home:[752,547],work:[728,516],outfit:2},
 {name:'Dalisay · Merchant',job:'Merchant',role:'Dalisay works the merchant shift and returns home at dusk.',home:[482,275],work:[578,310],outfit:3},
 {name:'Mina · Merchant',job:'Merchant',role:'Mina works the merchant shift and returns home at dusk.',home:[550,322],work:[576,319],outfit:0},
 {name:'Niko · Builder',job:'Builder',role:'Niko works the builder shift and returns home at dusk.',home:[280,499],work:[294,419],outfit:1},
 {name:'Inez · Builder',job:'Builder',role:'Inez works the builder shift and returns home at dusk.',home:[282,467],work:[553,342],outfit:2},
 {name:'Bayani · Guard',job:'Guard',role:'Bayani works the guard shift and returns home at dusk.',home:[253,433],work:[419,292],outfit:3},
 {name:'Luz · Guard',job:'Guard',role:'Luz works the guard shift and returns home at dusk.',home:[759,327],work:[717,308],outfit:0},
 {name:'Alon · Blacksmith',job:'Blacksmith',role:'Alon works the blacksmith shift and returns home at dusk.',home:[279,343],work:[218,297],outfit:1},
 {name:'Bituin · Dragon keeper',job:'Dragon keeper',role:'Bituin works the dragon keeper shift and returns home at dusk.',home:[432,490],work:[427,461],outfit:2},
 {name:'Hiraya · Dragon keeper',job:'Dragon keeper',role:'Hiraya works the dragon keeper shift and returns home at dusk.',home:[457,513],work:[444,459],outfit:3},
] as const
export const gameMinute=(ms:number)=>((Math.floor(ms/4000)*5)%1440)
type Point={x:number;y:number}
export function villageRoute(from:readonly number[],to:readonly number[]):Point[]{
 const snap=(p:readonly number[])=>{
  const x=Math.round(p[0]/4)*4,y=Math.round(p[1]/4)*4
  for(let r=0;r<=36;r+=4)for(let dy=-r;dy<=r;dy+=4)for(let dx=-r;dx<=r;dx+=4)
   if(!blocked(x+dx,y+dy))return {x:x+dx,y:y+dy}
  return {x,y}
 }
 const start=snap(from),goal=snap(to)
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
 const phase=day<465?'commute':day<630?'work':day<670?'break':day<705?'shopping':day<735?'social':day<1035?'work':'return'
 const walking=phase==='commute'||phase==='return'||phase==='shopping'
 const returning=phase==='return'
 const progress=phase==='commute'?(day-330)/135:returning?1-(day-1035)/135:
  phase==='shopping'?.76+(day-670)/35*.19:phase==='break'?.79:phase==='social'?.95:1
 const at=Math.min(route.length-1,Math.max(0,progress*(route.length-1)))
 const a=route[Math.floor(at)],b=route[Math.min(route.length-1,Math.floor(at)+1)]
 const move=at%1,dx=(b.x-a.x)*(returning?-1:1),dy=(b.y-a.y)*(returning?-1:1)
 return {x:a.x+(b.x-a.x)*move,y:a.y+(b.y-a.y)*move,dir:dx?(dx<0?1:3):(dy<0?0:2),walking,phase}
}
