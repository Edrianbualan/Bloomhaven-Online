import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fresh,work} from './farm'
import {home,homeAction} from './home'
import {door,inside,roomBlocked} from './house'
import {blocked} from './world'
test('farmhouse doors and aisle are walkable and furniture is solid',()=>{
 assert.equal(roomBlocked(inside.x,inside.y),false)
 assert.equal(blocked(door.x,door.y),false)
 assert.equal(roomBlocked(49,68),true)
 assert.equal(roomBlocked(110,105),true)
 assert.equal(roomBlocked(120,140),false)
})
test('home meal, energy and chest operations conserve items',()=>{
 const f=fresh()
 f.produce=[2,1,1,0,0,0,0,0]
 work(f,40,0,0,Date.now())
 assert.equal(home(f).energy,98)
 assert.match(homeAction(f,'cook',{item:1}),/prepared/)
 assert.deepEqual(f.produce.slice(0,3),[1,0,0])
 assert.deepEqual(home(f).food,[0,1,0,0])
 assert.match(homeAction(f,'transfer',{id:'f1',amount:2,deposit:true}),/do not have/)
 assert.match(homeAction(f,'transfer',{id:'f1',amount:1,deposit:true}),/Deposited/)
 assert.equal(home(f).chest.f1,1)
 assert.match(homeAction(f,'transfer',{id:'f1',amount:1,deposit:false}),/Withdrew/)
 assert.deepEqual(home(f).chest,{})
 assert.match(homeAction(f,'eat',{item:1}),/eaten/)
 assert.equal(home(f).energy,100)
 assert.equal(home(f).food[1],0)
 home(f).energy=0
 assert.match(work(f,41,0,0,Date.now()),/restore energy/)
 assert.match(homeAction(f,'rest'),/rested/)
})
