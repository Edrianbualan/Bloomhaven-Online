import {authClient} from './cloud'
export type SocialOp='list'|'block'|'unblock'|'report'|'greet'
export type SocialArgs=Record<string,string>
export const greetings={hello:'Hello!', 'good-harvest':'Good harvest!',thanks:'Thank you!'} as const
export const reportCategories={'harassment':'Harassment','inappropriate-name':'Inappropriate name','disruptive-behavior':'Disruptive behavior'} as const
export type SocialView={hidden:string[];roster:{id:string;name:string;blocked:boolean}[];inbox:{name:string;preset:keyof typeof greetings;sentAt:string}[]}
export async function social(operation:SocialOp,args:SocialArgs={}){
 const client=authClient()
 if(!client)throw new Error('Sign in to manage kingdom interactions.')
 const {data,error}=await client.rpc('bloomhaven_social',{operation,args})
 if(error)throw new Error(error.message)
 if(!data)throw new Error('Kingdom interactions returned no data.')
 return data
}
