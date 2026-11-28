const movement:Record<string,readonly [number,number]>={
 w:[0,-1],s:[0,1],a:[-1,0],d:[1,0],
 arrowup:[0,-1],arrowdown:[0,1],arrowleft:[-1,0],arrowright:[1,0],
}
const textEntry='input, textarea, select, [role="textbox"], [contenteditable]:not([contenteditable="false"])'

export function editable(target:EventTarget|null):boolean{
 return target instanceof Element && !!target.closest(textEntry)
}
export function ignoreGameplayKey(event:KeyboardEvent):boolean{
 return event.defaultPrevented||event.isComposing||event.key==='Process'||
  event.ctrlKey||event.metaKey||event.altKey||
  event.composedPath().some(editable)||editable(document.activeElement)
}
export function bindMovement(active:()=>boolean){
 const held=new Set<string>()
 const reset=()=>held.clear()
 const down=(e:KeyboardEvent)=>{
  const key=e.key.toLowerCase()
  if(!active()||e.repeat||ignoreGameplayKey(e)||!Object.hasOwn(movement,key))return
  held.add(key)
  if(key.startsWith('arrow')&&e.cancelable)e.preventDefault()
 }
 const up=(e:KeyboardEvent)=>{held.delete(e.key.toLowerCase())}
 const focus=(e:FocusEvent)=>{if(e.composedPath().some(editable))reset()}
 window.addEventListener('keydown',down)
 window.addEventListener('keyup',up)
 window.addEventListener('blur',reset)
 document.addEventListener('visibilitychange',reset)
 document.addEventListener('focusin',focus)
 return {
  reset,
  vector(){
   let x=0,y=0
   for(const key of held){const [dx,dy]=movement[key];x+=dx;y+=dy}
   return {x:Math.sign(x),y:Math.sign(y)}
  },
  destroy(){
   reset()
   window.removeEventListener('keydown',down)
   window.removeEventListener('keyup',up)
   window.removeEventListener('blur',reset)
   document.removeEventListener('visibilitychange',reset)
   document.removeEventListener('focusin',focus)
  },
 }
}

