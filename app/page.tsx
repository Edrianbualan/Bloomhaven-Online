'use client'
import {useEffect,useState} from 'react'
import type {Session} from '@supabase/supabase-js'
import Play from './play'
import {authClient,configured,connected,request,type Cloud} from '../game/cloud'

const screens={login:'Sign in',signup:'Create account',confirm:'Check your email',forgot:'Forgot password',reset:'Reset password',welcome:'Bloomhaven Online'} as const
type Screen=keyof typeof screens
export default function Lobby(){
 const [screen,setScreen]=useState<Screen>('welcome'),[session,setSession]=useState<Session|null>(null)
 const [cloud,setCloud]=useState<{id:string;save:Cloud}|null>(null),[guest,setGuest]=useState(false),[help,setHelp]=useState(false)
 const [message,setMessage]=useState(''),[pending,setPending]=useState(false),[retry,setRetry]=useState(0)
 const [recoveryReady,setRecoveryReady]=useState(false)
 const accountId=session?.user.id
 useEffect(()=>{
  const client=authClient()
  if(!client)return
  const mode=new URLSearchParams(location.search).get('auth')
  if(mode==='recovery')setScreen('reset')
  if(mode==='confirmation')setScreen('confirm')
  const {data}=client.auth.onAuthStateChange((event,next)=>{
   if(event==='PASSWORD_RECOVERY'){setRecoveryReady(true);setCloud(null);setScreen('reset')}
   setSession(next)
   if(next)setGuest(false)
   else setCloud(null)
  })
  return()=>data.subscription.unsubscribe()
 },[])
 const isReset=screen==='reset'
 useEffect(()=>{
  if(!accountId||isReset)return
  let cancelled=false
  request('load').then(save=>{
   if(cancelled)return
   setCloud({id:accountId,save:connected(save,save.appearance.outfit===undefined)})
   setMessage('')
   if(location.search.includes('auth='))history.replaceState(null,'',location.pathname)
  }).catch(()=>{if(!cancelled)setMessage('Could not load the cloud farm. Check the connection and database setup.')})
  return()=>{cancelled=true}
 },[accountId,isReset,retry])
 async function submit(event:React.FormEvent<HTMLFormElement>){
  event.preventDefault()
  const client=authClient()
  if(!client||pending)return
  const form=new FormData(event.currentTarget),email=String(form.get('email')||'').trim()
  const password=String(form.get('password')||''),username=String(form.get('username')||'').trim()
  const redirect=(mode:string)=>new URL('?auth='+mode,location.href).toString()
  setPending(true);setMessage('')
  try{
   if(screen==='signup'){
    if(username.length<2)throw new Error('Choose a username between 2 and 24 characters.')
    const {error}=await client.auth.signUp({email,password,options:{emailRedirectTo:redirect('confirmation'),data:{bloomhaven_name:username}}})
    if(error)throw error
    setScreen('confirm');setMessage('Open the confirmation link in your email, then return to Bloomhaven.')
   }else if(screen==='login'){
    const {error}=await client.auth.signInWithPassword({email,password})
    if(error)throw error
   }else if(screen==='forgot'){
    const {error}=await client.auth.resetPasswordForEmail(email,{redirectTo:redirect('recovery')})
    if(error)throw error
    setScreen('confirm');setMessage('If this address has an account, a recovery link will arrive by email.')
   }else if(screen==='reset'){
    if(!session||!recoveryReady)throw new Error('Open a fresh recovery link from your email.')
    const {error}=await client.auth.updateUser({password})
    if(error)throw error
    setRecoveryReady(false)
    history.replaceState(null,'',location.pathname)
    setScreen('welcome')
   }
  }catch(e){setMessage(e instanceof Error?e.message:'Account request failed. Please try again.')}
  finally{setPending(false)}
 }
 async function logout(){
  const client=authClient()
  if(!client)return
  const {error}=await client.auth.signOut({scope:'local'})
  if(error)throw error
  setRecoveryReady(false);setCloud(null);setSession(null);setScreen('welcome');setGuest(false);setMessage('')
  if(location.search.includes('auth='))history.replaceState(null,'',location.pathname)
 }
 function open(next:Screen){setMessage('');setScreen(next)}
 if(session&&cloud?.id===accountId&&!isReset)return <Play key={accountId} cloud={cloud!.save} logout={logout} suggestedName={session.user.user_metadata.bloomhaven_name}/>
 if(guest&&!session)return <Play key="guest" returnToWelcome={()=>{setGuest(false);open('welcome')}}/>
 const isForm=['signup','login','forgot','reset'].includes(screen)
 return <>
  <Play key="backdrop" backdrop/>
  <div className={screen==='welcome'?'curtain welcome kingdomWelcome':'curtain welcome'}>
   <section className="dialog frame welcomeDialog" aria-label={screens[screen]}>
    <div className="welcomeMark" aria-hidden="true"><i/><i/><i/></div>
    <h1>{screens[screen]}{screen==='welcome'&&<span>Age of Kingdoms</span>}</h1>
    {screen==='welcome'&&<p>Explore seven regions, meet working villagers, and raise your own dragon.</p>}
    {session&&!isReset?<div className="settings"><span>{message?'Cloud farm unavailable':'Opening your farm…'}</span>{!!message&&<button onClick={()=>{setMessage('');setRetry(n=>n+1)}}>Retry</button>}<button onClick={()=>void logout().catch(()=>setMessage('Sign-out failed. Try again.'))}>Sign out</button></div>:screen==='welcome'?<div className="welcomeButtons">
     <button className="primary" onClick={()=>setGuest(true)}>Play as guest</button>
     <button disabled={!configured} onClick={()=>open('signup')}>Create account</button><button disabled={!configured} onClick={()=>open('login')}>Sign in</button>
     <button onClick={()=>setHelp(!help)} aria-expanded={help}>How to play</button>
    </div>:isForm?<form className="accountForm" key={screen} onSubmit={submit}>
     {screen==='signup'&&<label>Username<input name="username" minLength={2} maxLength={24} required autoComplete="nickname"/></label>}
     {!isReset&&<label>Email<input name="email" type="email" required autoComplete="email"/></label>}
     {screen!=='forgot'&&<label>{isReset?'New password':'Password'}<input name="password" type="password" minLength={screen==='login'?1:8} required autoComplete={screen==='login'?'current-password':'new-password'}/></label>}
     <button className="primary" disabled={pending||(isReset&&!recoveryReady)}>{pending?'Please wait…':screen==='forgot'?'Send recovery link':screens[screen]}</button>
     {screen==='login'&&<button type="button" onClick={()=>open('forgot')}>Forgot password?</button>}
     <button type="button" onClick={()=>{if(isReset&&session){void logout().catch(()=>setMessage('Sign-out failed. Try again.'))}else{setRecoveryReady(false);open('welcome')}}}>Back</button>
    </form>:<button onClick={()=>open('login')}>Return to sign in</button>}
    {screen==='welcome'&&<p className="titleVersion">V6.2 · Kingdoms and Careers</p>}
    {help&&screen==='welcome'&&<p>Use WASD, the arrow keys, or the touch joystick to move. Choose a tool and press Space or tap a plot to work it. Press E or tap Talk near Lina to trade.</p>}
    {!configured&&screen==='welcome'&&<p className="accountNote">Guest saves stay on this device. Cloud accounts require a configured server.</p>}
    {isReset&&!recoveryReady&&!message&&<p role="status">Open the recovery link from your email to continue.</p>}
    {!!message&&<p role="status">{message}</p>}
   </section>
  </div>
 </>
}
