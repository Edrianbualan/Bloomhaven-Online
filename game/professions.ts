import type {Profession} from './cloud'
export const professions={
 Farmer:{task:'Plant, water, and harvest crops to earn 5 XP per action.',title:'Harvest Steward'},
 Merchant:{task:'Buy a seed packet or sell a crop to Lina to earn 8 XP per trade.',title:'Market Trader'},
 Builder:{task:'Plant a flower in a kingdom’s royal garden to earn 30 XP.',title:'Garden Maker'},
 Explorer:{task:'Enter Tala Keep for the first time to earn 30 XP.',title:'Keep Wayfarer'},
} satisfies Record<Profession,{task:string;title:string}>
export const professionLevel=(xp:number)=>1+Math.floor(xp/30)
