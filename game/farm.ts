import {home,type Home} from './home'
export const crops = [
  {name:'Carrot', time:18, buy:12, sell:28, color:'#fa9352'},
  {name:'Tomato', time:28, buy:18, sell:41, color:'#ee6554'},
  {name:'Potato', time:23, buy:15, sell:35, color:'#d6aa62'},
  {name:'Corn', time:35, buy:23, sell:52, color:'#f7cf63'},
  {name:'Rice', time:26, buy:16, sell:38, color:'#e7dc90'},
  {name:'Strawberry', time:31, buy:22, sell:50, color:'#e65072'},
  {name:'Pineapple', time:44, buy:34, sell:74, color:'#f0aa51'},
  {name:'Watermelon', time:40, buy:30, sell:67, color:'#79b648'},
]
export type Plot = {soil:boolean; crop?:number; watered?:number}
export type Farm = {coins:number; seeds:number[]; produce:number[]; plots:Plot[]; steps:number; actions:number[]; home?:Home}
export const fresh = ():Farm => ({
  coins:500,seeds:[8,4,0,0,0,0,0,0],produce:crops.map(()=>0),steps:0,actions:[0,0,0,0,0,0,0],
  plots:Array.from({length:48},(_,i)=>i<6?{soil:true,crop:i%2,watered:i<4?1:undefined}:{soil:i<32})
})
export const ready=(p:Plot,now:number)=>p.crop!==undefined && p.watered!==undefined && now-p.watered>=crops[p.crop].time*1000
export function work(f:Farm,i:number,tool:number,seed:number,now:number){
  const p=f.plots[i]
  const state=home(f)
  if(!p)return 'Use tools inside the garden.'
  if(state.energy<2)return 'Rest at home or eat a meal to restore energy.'
  if(tool===0 && !p.soil){p.soil=true;f.actions[0]++;state.energy-=2;return 'Soil prepared.'}
  if(tool===1 && p.soil && p.crop===undefined && f.seeds[seed]>0){
    f.seeds[seed]--;p.crop=seed;f.actions[1]++;state.energy-=2;return crops[seed].name+' planted.'
  }
  if(tool===2 && p.crop!==undefined && p.watered===undefined){
    p.watered=now;f.actions[2]++;state.energy-=2;return 'Watered. This crop can now grow.'
  }
  if(tool===3 && ready(p,now)){
    const crop=p.crop!;f.produce[crop]++;f.plots[i]={soil:true};f.actions[3]++;state.energy-=2;return crops[crop].name+' harvested!'
  }
  if(tool===1)return f.seeds[seed]?'Plant on prepared, empty soil.':'Buy more seeds from Lina.'
  if(tool===2)return p.watered===undefined?'Plant a seed first.':'Already watered.'
  if(tool===3)return 'Only mature crops can be picked.'
  return 'This tile is already tilled.'
}
export function trade(f:Farm,i:number,buy:boolean){
  const c=crops[i]
  if(!c)return 'Unknown crop.'
  if(buy && f.coins>=c.buy){f.coins-=c.buy;f.seeds[i]++;f.actions[4]++;return c.name+' seeds purchased.'}
  if(!buy && f.produce[i]){f.coins+=c.sell;f.produce[i]--;f.actions[5]++;return c.name+' sold.'}
  return buy?'You need more coins.':'You have none to sell.'
}
