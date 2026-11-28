'use client'
import type {Action,KingdomArgs,KingdomDirectory,LinkStatus} from '../game/kingdom'
export function KingdomPanel({directory,status,presence,busy,error,act}:{directory:KingdomDirectory|null;status:LinkStatus;presence:number|null;busy:boolean;error:string;act:(operation:Action,args?:KingdomArgs)=>void}){
 const current=directory?.active
 return <div className="kingdomPanel">
  {current&&<div className="kingdomCurrent">
   <strong>{current.name}</strong><span>{status} · {presence??current.online}/{current.capacity} online</span>
   <p>Royal garden · {current.garden??0}/8 planting contributions</p>
   {current.code&&<label>Invitation code <input readOnly value={current.code} onFocus={e=>e.currentTarget.select()}/></label>}
   <button disabled={busy} onClick={()=>act('leave')}>Leave kingdom</button>
  </div>}
  <h3>Visit a kingdom</h3>
  {!directory&&!error&&<p>Loading kingdoms…</p>}
  {directory?.rooms.map(room=><div className="kingdomRow" key={room.id}>
   <div><strong>{room.name}</strong><small>{room.description}</small><small>{room.online} online · {room.members}/{room.capacity} memberships</small></div>
   <button disabled={busy||current?.id===room.id||room.members>=room.capacity} onClick={()=>act('join',{id:room.id})}>{current?.id===room.id?'Joined':room.members>=room.capacity?'Full':'Join'}</button>
  </div>)}
  <form className="accountForm" onSubmit={e=>{e.preventDefault();act('join',{code:String(new FormData(e.currentTarget).get('code'))})}}>
   <label>Join by invitation code<input name="code" required maxLength={32} autoComplete="off" spellCheck={false}/></label>
   <button disabled={busy}>Join by code</button>
  </form>
  {!directory?.rooms.some(room=>room.owned)&&<details>
   <summary>Create private kingdom</summary>
   <form className="accountForm" onSubmit={e=>{e.preventDefault();const data=new FormData(e.currentTarget);act('create',{name:String(data.get('name')),description:String(data.get('description'))})}}>
    <label>Kingdom name<input name="name" required minLength={3} maxLength={32}/></label>
    <label>Description <input name="description" maxLength={120}/></label>
    <button disabled={busy}>Create private kingdom</button>
   </form>
  </details>}
  {error&&<p role="alert">{error}</p>}
 </div>
}
