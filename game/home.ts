import {crops,type Farm} from './farm'
export const MAX_ENERGY=100
export const recipes=[
 {name:'Cooked rice',ingredients:[4],energy:22,color:'#f4dfa2'},
 {name:'Vegetable soup',ingredients:[0,1,2],energy:42,color:'#e8a766'},
 {name:'Corn skillet',ingredients:[3],energy:19,color:'#f4ca70'},
 {name:'Island fruit bowl',ingredients:[5,6,7],energy:48,color:'#ea9195'},
]
export type Home={energy:number;chest:Record<string,number>;food:number[]}
export const home=(farm:Farm)=>farm.home??={energy:MAX_ENERGY,chest:{},food:recipes.map(()=>0)}
export const groups=['All','Tools','Seeds','Crops','Food'] as const
export type Group=typeof groups[number]
export const tools=['Hoe','Seed pouch','Watering can','Harvest basket']
export function catalogue(farm:Farm){
 const state=home(farm)
 return [
  ...tools.map((name,i)=>({id:'t'+i,name,group:'Tools' as const,description:['Prepare rough soil.','Plant the selected seed.','Start a planted crop growing.','Pick ripe crops.'][i],count:1,color:'#d0bc8b',icon:i})),
  ...crops.map((c,i)=>({id:'s'+i,name:c.name+' seeds',group:'Seeds' as const,description:'Plant in prepared soil. '+c.time+' seconds to grow after watering.',count:farm.seeds[i],color:c.color,icon:1})),
  ...crops.map((c,i)=>({id:'c'+i,name:c.name,group:'Crops' as const,description:'Sell for '+c.sell+' coins at Lina’s stall, or keep as an ingredient.',count:farm.produce[i],color:c.color,icon:9})),
  ...recipes.map((r,i)=>({id:'f'+i,name:r.name,group:'Food' as const,description:'Restores '+r.energy+' energy. Made with '+r.ingredients.map(j=>crops[j].name.toLowerCase()).join(', ')+'.',count:state.food[i],color:r.color,icon:10})),
 ]
}
export function homeAction(farm:Farm,action:'rest'|'cook'|'eat'|'transfer',args:{item?:number;id?:string;amount?:number;deposit?:boolean}={}){
 const state=home(farm),i=args.item??-1
 if(action==='rest'){state.energy=MAX_ENERGY;return 'You feel rested.'}
 if(action==='cook'||action==='eat'){
  const r=recipes[i]
  if(!r)return 'Choose a meal.'
  if(action==='cook'){
   if(r.ingredients.some(j=>farm.produce[j]<1))return 'You need more ingredients.'
   for(const crop of r.ingredients)farm.produce[crop]--
   state.food[i]++;return r.name+' prepared.'
  }
  if(!state.food[i])return 'You do not have that meal.'
  if(state.energy===MAX_ENERGY)return 'Your energy is already full.'
  state.food[i]--;state.energy=Math.min(MAX_ENERGY,state.energy+r.energy);return r.name+' eaten.'
 }
 const id=args.id??'',amount=args.amount??0
 if(!/^[sc][0-7]$|^f[0-3]$/.test(id)||!Number.isSafeInteger(amount)||amount<1)return 'Choose a valid quantity.'
 const inventory=id[0]==='s'?farm.seeds:id[0]==='c'?farm.produce:state.food
 const index=Number(id[1]),stored=state.chest[id]??0
 if(args.deposit){
  if(inventory[index]<amount)return 'You do not have that many.'
  if(!stored&&Object.keys(state.chest).length>=40)return 'The chest is full.'
  inventory[index]-=amount;state.chest[id]=stored+amount
 }else{
  if(stored<amount)return 'The chest does not hold that many.'
  inventory[index]+=amount
  if(stored===amount)delete state.chest[id];else state.chest[id]=stored-amount
 }
 return (args.deposit?'Deposited ':'Withdrew ')+amount+'.'
}
