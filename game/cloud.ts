import type {SocialArgs,SocialOp,SocialView} from './social'
import type {Development,ModerationArgs,ModerationOp,ModerationView} from './development'
import {createClient} from '@supabase/supabase-js'
import type {Farm} from './farm'
import type {Checkpoint} from './engine'
import type {Action,KingdomArgs,KingdomDirectory} from './kingdom'

const url=process.env.NEXT_PUBLIC_SUPABASE_URL
const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
export const configured=!!url && !!key
export type Profession='Farmer'|'Blacksmith'|'Miner'|'Merchant'|'Builder'|'Fisherman'|'Explorer'|'Knight'|'Mage'|'Dragon Keeper'|'Lumberjack'|'Village Leader'
export type ProfessionProgress={chosen:Profession;xp:Record<Profession,number>}
import type {Journey,JourneyOp,JourneyArgs} from './journey'
type Database={public:{Tables:Record<never,never>;Views:Record<never,never>;Functions:{
 bloomhaven_kingdom:{Args:{operation:Action;args:KingdomArgs};Returns:KingdomDirectory}
 bloomhaven_social:{Args:{operation:SocialOp;args:SocialArgs};Returns:SocialView}
 bloomhaven_development:{Args:{operation:'read'|'build';args:Record<string,never>};Returns:Development}
 bloomhaven_moderation:{Args:{operation:ModerationOp;args:ModerationArgs};Returns:ModerationView}
 bloomhaven_bakery:{Args:{item:string};Returns:Save}
 bloomhaven_journey:{Args:{operation:JourneyOp;args:JourneyArgs};Returns:Journey}
 bloomhaven_profession:{Args:{operation:'read'|'choose'|'keep';choice:Profession|null};Returns:ProfessionProgress}
 bloomhaven_save:{Args:{operation:Operation;expected_revision:number|null;args:Args};Returns:Save}
}}}
let client:ReturnType<typeof createClient<Database>>|undefined
export const authClient=()=>client??=(configured?createClient<Database>(url!,key!):undefined)
type Args=Record<string, string|number|boolean[]>
type Operation='load'|'work'|'buy'|'sell'|'walk'|'profile'|'position'|'import_layout'|'home'
export type Save={
 farm:Farm;position:Checkpoint;revision:number;serverTime:number;message:string;
 username:string;appearance:{outfit?:number}
}
export type Cloud={
 initial:Save;enteredAt:number;needsProfile:boolean;
 run:(operation:Operation,args?:Args)=>Promise<Save>
}
export function connected(initial:Save,needsProfile:boolean):Cloud{
 let revision=initial.revision
 let queue=Promise.resolve<unknown>(undefined)
 return {initial,enteredAt:performance.now(),needsProfile,run(operation,args={}){
  const result=queue.then(async()=>{
   const data=await request(operation,revision,args)
   revision=data.revision
   return data
  })
  queue=result.catch(()=>{})
  return result
 }}
}
export async function request(operation:Operation,revision:number|null=null,args:Args={}){
 const client=authClient()
 if(!client)throw new Error('Cloud accounts require a Bloomhaven Supabase project.')
 const {data,error}=await client.rpc('bloomhaven_save',{operation,expected_revision:revision,args})
 if(error)throw new Error(error.message)
 if(!data)throw new Error('The cloud server returned an empty save.')
 return data
}


export async function profession(operation:'read'|'choose'|'keep',choice:Profession|null=null){
 const client=authClient()
 if(!client)throw new Error('Sign in to choose a profession.')
 const {data,error}=await client.rpc('bloomhaven_profession',{operation,choice})
 if(error)throw new Error(error.message)
 if(!data)throw new Error('The profession service returned no data.')
 return data
}
