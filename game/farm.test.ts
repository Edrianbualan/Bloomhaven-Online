import {test} from 'node:test'
import assert from 'node:assert/strict'
import {crops,fresh,ready,trade,work} from './farm'
import {blocked,bridges,lina,shore,riverWidth,spawn} from './world'
test('farming cycle consumes one seed and yields one crop',()=>{
 const f=fresh(), i=40,t=100_000
 work(f,i,1,0,t);assert.equal(f.seeds[0],8)
 work(f,i,0,0,t);work(f,i,1,0,t);work(f,i,1,0,t)
 assert.equal(f.seeds[0],7);assert.equal(ready(f.plots[i],t+99_000),false)
 work(f,i,2,0,t);work(f,i,2,0,t+1000)
 const ripe=t+crops[0].time*1000
 work(f,i,3,0,ripe-1);assert.equal(f.produce[0],0)
 work(f,i,3,0,ripe);work(f,i,3,0,ripe)
 assert.equal(f.produce[0],1);assert.deepEqual(f.plots[i],{soil:true})
 trade(f,0,false);trade(f,0,false);trade(f,0,true)
 assert.equal(f.coins,516);assert.equal(f.seeds[0],8)
})
test('farm gate, soil, merchant, and east bank are connected',()=>{
 const visited=new Set<string>(), queue=[[spawn.x,spawn.y]]
 let merchant=false, garden=false, east=false
 for(let i=0;i<queue.length;i++){
  const [x,y]=queue[i]
  merchant ||= Math.hypot(x-lina.x,y-lina.y)<30
  garden ||= x>370&&x<460&&y>350&&y<375
  east ||= x>765
  if(merchant&&garden&&east)break
  for(const [nx,ny] of [[x+4,y],[x-4,y],[x,y+4],[x,y-4]]){
   const key=nx+','+ny
   if(!visited.has(key)&&!blocked(nx,ny)){visited.add(key);queue.push([nx,ny])}
  }
 }
 assert.ok(merchant&&garden&&east)
 assert.equal(blocked(shore(150)+riverWidth(150)/2,150),true)
 for(const y of bridges)assert.equal(blocked(shore(y)+riverWidth(y)/2,y),false)
})
