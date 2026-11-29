import {authClient} from './cloud'
export type Development={level:number;nextCoins:number;nextOre:number;nextLumber:number;message:string}
export type ModerationOp='list'|'resolve'
export type ModerationArgs=Record<string,string|number>
export type ModerationView={reports:{id:number;player:string;category:string;createdAt:string;status:'open'|'actioned'|'dismissed';note:string|null}[]}
export async function development(operation:'read'|'build'='read'){
 const client=authClient();if(!client)throw new Error('Sign in to view community plans.')
 const {data,error}=await client.rpc('bloomhaven_development',{operation,args:{}})
 if(error)throw new Error(error.message);if(!data)throw new Error('Community building plans are unavailable.')
 return data
}
export async function moderation(operation:ModerationOp='list',args:ModerationArgs={}){
 const client=authClient();if(!client)throw new Error('Moderator access requires an account.')
 const {data,error}=await client.rpc('bloomhaven_moderation',{operation,args})
 if(error)throw new Error(error.message);if(!data)throw new Error('Moderation inbox is unavailable.')
 return data
}
