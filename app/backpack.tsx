'use client'
import {useState,type ReactNode} from 'react'
import {catalogue,groups,home,type Group} from '../game/home'
import type {Farm} from '../game/farm'
export function Backpack({farm,storage,icon,equip,eat,transfer}:{farm:Farm;storage:boolean;icon:(n:number,color:string)=>ReactNode;equip:(i:number)=>void;eat:(i:number)=>void;transfer:(id:string,n:number,deposit:boolean)=>void}){
 const [group,setGroup]=useState<Group>('All'),[search,setSearch]=useState(''),[sort,setSort]=useState(false),[selected,setSelected]=useState(''),[amount,setAmount]=useState('1')
 const all=catalogue(farm),chest=home(farm).chest
 const items=all.filter(item=>(group==='All'||item.group===group)&&item.name.toLowerCase().includes(search.toLowerCase()))
 if(sort)items.sort((a,b)=>a.name.localeCompare(b.name))
 const item=all.find(p=>p.id===selected)
 const grid=(inside:boolean)=>{
  const list=items.filter(p=>inside?chest[p.id]>0:p.count>0)
  const count=inside?Object.keys(chest).length:all.filter(p=>p.count>0).length
  return <section className="satchelGrid" aria-label={inside?'Chest contents':'Backpack contents'} onDragOver={e=>{if(storage)e.preventDefault()}} onDrop={e=>{
   e.preventDefault();const [source,id]=e.dataTransfer.getData('text/plain').split(':')
   if(storage&&source===(inside?'bag':'chest')&&/^[sc][0-7]$|^f[0-3]$/.test(id))transfer(id,1,inside)
  }}>
   <header>{inside?'Chest':'Backpack'} <small>{count} / {inside?40:30} slots</small></header>
   <div className="itemSlots">{Array.from({length:inside?40:30},(_,i)=>{
    const p=list[i]
    return p?<button key={p.id} className={selected===p.id?'chosen':''} title={p.name} aria-label={(inside?'Chest: ':'')+p.name} draggable={storage&&p.group!=='Tools'}
       onDragStart={e=>e.dataTransfer.setData('text/plain',(inside?'chest':'bag')+':'+p.id)} onClick={()=>{setSelected(p.id);setAmount('1')}}>
       {icon(p.icon,p.color)}<b>{inside?chest[p.id]:p.count}</b>
      </button>:<span key={'empty'+i} aria-hidden="true"/>
   })}</div>
  </section>
 }
 const quantity=Number(amount),valid=Number.isSafeInteger(quantity)&&quantity>0
 return <>
  <div className="packFilters"><div aria-label="Item categories">{groups.map(g=><button key={g} aria-pressed={g===group} onClick={()=>setGroup(g)}>{g}</button>)}</div><label>Search <input value={search} onChange={e=>setSearch(e.target.value)} /></label><button aria-pressed={sort} onClick={()=>setSort(!sort)}>Sort A–Z</button></div>
  <div className={storage?'dualPack':'singlePack'}>{grid(false)}{storage&&grid(true)}</div>
  {item&&<div className="itemDetails"><strong>{item.name}</strong><p>{item.description}</p>
   {item.count>0&&(item.group==='Tools'||item.group==='Seeds')&&<button onClick={()=>equip(Number(item.id[1])+(item.group==='Seeds'?4:0))}>Equip</button>}
   {item.count>0&&item.group==='Food'&&<button onClick={()=>eat(Number(item.id[1]))}>Eat</button>}
   {storage&&item.group!=='Tools'&&<div className="moveStack"><label>Quantity <input type="number" min={1} value={amount} onChange={e=>setAmount(e.target.value)}/></label>
    <button disabled={!valid||item.count<quantity} onClick={()=>transfer(item.id,quantity,true)}>Deposit</button><button disabled={!item.count} onClick={()=>transfer(item.id,item.count,true)}>Deposit all</button>
    <button disabled={!valid||(chest[item.id]??0)<quantity} onClick={()=>transfer(item.id,quantity,false)}>Withdraw</button><button disabled={!chest[item.id]} onClick={()=>transfer(item.id,chest[item.id],false)}>Withdraw all</button>
   </div>}
  </div>}
 </>
}
