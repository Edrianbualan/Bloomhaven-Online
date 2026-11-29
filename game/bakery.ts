import {authClient,type Save} from './cloud'
export type BakedGood='seed-roll'|'honey-loaf'
export async function buyBakedGood(item:BakedGood):Promise<Save>{
 const client=authClient();if(!client)throw new Error('Sign in to purchase bakery goods.')
 const {data,error}=await client.rpc('bloomhaven_bakery',{item})
 if(error)throw new Error(error.message);if(!data)throw new Error('The bakery did not confirm the order.')
 return data
}
