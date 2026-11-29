'use client'
import {useState} from 'react'
import {greetings,reportCategories,type SocialArgs,type SocialOp,type SocialView} from '../game/social'
import type {ModerationView} from '../game/development'
export function SocialPanel({view,busy,act,moderationView,moderationBusy,moderationError,moderate}:{view:SocialView|null;busy:boolean;act:(op:SocialOp,args:SocialArgs)=>void;moderationView:ModerationView|null;moderationBusy:boolean;moderationError:string;moderate:(op:'list'|'resolve',args?:{id?:number;status?:string;note?:string})=>void}){
 const [report,setReport]=useState<string|null>(null)
 return <>
  <h3>Kingdom members</h3>
  {view?.roster.map(player=><div className="kingdomRow" key={player.id}>
   <strong>{player.name}</strong>
   <div>
    <button disabled={busy} onClick={()=>act(player.blocked?'unblock':'block',{player:player.id})}>{player.blocked?'Unblock':'Block'}</button>
    {!player.blocked&&<><button disabled={busy} onClick={()=>setReport(report===player.id?null:player.id)}>Report</button>
     <form className="accountForm" onSubmit={e=>{e.preventDefault();act('greet',{player:player.id,preset:String(new FormData(e.currentTarget).get('preset'))})}}>
      <label>Greeting<select name="preset">{Object.entries(greetings).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label><button disabled={busy}>Send greeting</button>
     </form></>}
    {report===player.id&&!player.blocked&&<form className="accountForm" onSubmit={e=>{e.preventDefault();act('report',{player:player.id,category:String(new FormData(e.currentTarget).get('category'))});setReport(null)}}>
     <label>Report category<select name="category">{Object.entries(reportCategories).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label><button disabled={busy}>Submit report</button>
    </form>}
   </div>
  </div>)}
  {view?.roster.length===0&&<p>No other members are available.</p>}
  {!!view?.inbox.length&&<><h3>Recent greetings</h3><ul>{view.inbox.map(item=><li key={item.sentAt+item.name}>{item.name} · {greetings[item.preset]}</li>)}</ul></>}
  <details><summary>Moderator desk</summary>
   {!moderationView&&<button disabled={moderationBusy} onClick={()=>moderate('list')}>Open moderation queue</button>}
   {moderationView&&<><h3>Recent reports</h3>{moderationView.reports.map(item=><form className="accountForm" key={item.id} onSubmit={e=>{e.preventDefault();const values=new FormData(e.currentTarget);moderate('resolve',{id:item.id,status:String(values.get('status')),note:String(values.get('note'))})}}>
    <strong>#{item.id} · {item.player}</strong><small>{item.category} · {new Date(item.createdAt).toLocaleString()} · {item.status}</small>{item.note&&<p>{item.note}</p>}
    {item.status==='open'&&<><label>Outcome<select name="status"><option value="actioned">Actioned</option><option value="dismissed">Dismissed</option></select></label><label>Private moderator note<input name="note" maxLength={300}/></label><button disabled={moderationBusy}>Save review</button></>}
   </form>)}</>}
   {moderationError&&<p role="alert">{moderationError}</p>}
  </details>
 </>
}
