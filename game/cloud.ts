import {createClient} from '@supabase/supabase-js'
import type {Farm} from './farm'
import type {Checkpoint} from './engine'

const url=process.env.NEXT_PUBLIC_SUPABASE_URL
const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
export const configured=!!url && !!key
type Database={public:{Tables:Record<never,never>;Views:Record<never,never>;Functions:{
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
