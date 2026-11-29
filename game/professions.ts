import type {Profession} from './cloud'
export const professions={
 Farmer:{task:'Plant, water, and harvest crops to earn 5 XP per action.',title:'Harvest Steward'},
 Blacksmith:{task:'Forge a new blade at Ironleaf Smithy to earn 12 XP.',title:'Master Smith'},
 Miner:{task:'Mine ore at a regional landmark to earn 8 XP.',title:'Deep Delver'},
 Merchant:{task:'Buy a seed packet or sell a crop to Lina to earn 8 XP per trade.',title:'Market Trader'},
 Builder:{task:'Plant a flower in a kingdom’s royal garden to earn 30 XP.',title:'Garden Maker'},
 Fisherman:{task:'Fish from Coral Islands pier to earn 8 XP per catch.',title:'Tide Caller'},
 Explorer:{task:'Discover regional landmarks to earn 5 XP and enter Tala Keep for 30 XP.',title:'Fartrail Guide'},
 Knight:{task:'Complete peaceful trail adventures to earn 12 XP.',title:'Lantern Knight'},
 Mage:{task:'Cast a field spell at a regional landmark to earn 8 XP.',title:'Wayfinder Arcanist'},
 'Dragon Keeper':{task:'Hatch, feed, or rest your companion at a sanctuary to earn XP.',title:'Wyrm Tender'},
 Lumberjack:{task:'Gather timber from a regional woodland to earn 8 XP.',title:'Forest Steward'},
 'Village Leader':{task:'Contribute to community building projects to earn XP.',title:'Steward of Bloomhaven'},
} satisfies Record<Profession,{task:string;title:string}>
export const professionLevel=(xp:number)=>1+Math.floor(xp/30)
