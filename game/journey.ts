import {authClient} from './cloud'
import type {RegionId} from './regions'
import type {Checkpoint} from './engine'
export const blades=[
 {name:'Wooden Sword',color:'#ab8967'},{name:'Stone Sword',color:'#a09f91'},
 {name:'Iron Sword',color:'#adbed0'},{name:'Steel Sword',color:'#d2d6d7'},
 {name:'Golden Sword',color:'#dfb563'},{name:'Crystal Sword',color:'#8bd3d0'},
 {name:'Dragonstone Sword',color:'#d6837d'},{name:'Moonlight Sword',color:'#c8ade5'},
]
export const species=['Forest','Fire','Water','Ice','Crystal','Golden','Moonlight']
export type Dragon={kind:number;name:string;bond:number}
export type Journey={visited:RegionId[];finds:RegionId[];supplies:number;dragon:Dragon|null;tier?:number;houseLevel?:number;scoutedAt?:number;checkpoint?:Checkpoint|null;message?:string;ore?:number;lumber?:number;fish?:number;magic?:number;adventures?:number;roleXP?:Record<string,number>;cooldowns?:Record<string,number>;furniture?:string[]}
export type JourneyOp='read'|'travel'|'return'|'position'|'gather'|'hatch'|'feed'|'upgrade'|'flight'|'scout'|'house'|'mine'|'chop'|'fish'|'cast'|'adventure'|'sanctuary'|'furnish'
export type JourneyArgs=Record<string,string|number>
export const newJourney=():Journey=>({visited:[],finds:[],supplies:0,dragon:null})
export const dragonStage=(bond:number)=>bond>=10?2:bond>=4?1:0
export async function journey(operation:JourneyOp,args:JourneyArgs={}){
 const client=authClient()
 if(!client)throw new Error('Cloud journeys require an account.')
 const {data,error}=await client.rpc('bloomhaven_journey',{operation,args})
 if(error)throw new Error(error.message)
 return data
}

export function dragonFlightAllowed(state:Journey,where:Checkpoint|undefined,destination:string){
 if((state.dragon?.bond??0)<10||!where||where.map==='house'||where.map==='castle')return false
 const from=where.map??'village'
 return from!==destination&&(destination==='village'||state.visited.some(id=>id===destination))
}

export const houseLevels=['Wooden Cottage','Medieval House','Stone Manor','Noble Estate','Personal Castle']
