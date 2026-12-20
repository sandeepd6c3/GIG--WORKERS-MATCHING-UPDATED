import React,{useEffect,useRef,useState} from 'react';
const clientId=import.meta.env.VITE_GOOGLE_CLIENT_ID;
export default function GoogleAuthButton({onSuccess,onError,disabled,text='continue_with'}){
 const ref=useRef(null),callbacks=useRef({onSuccess,onError}),[state,setState]=useState('loading');
 callbacks.current={onSuccess,onError};
 useEffect(()=>{
  if(!clientId){setState('unavailable');return;}
  let timer,timeout;
  const render=()=>{if(!window.google?.accounts?.id||!ref.current)return;clearInterval(timer);clearTimeout(timeout);window.google.accounts.id.initialize({client_id:clientId,callback:r=>r.credential?callbacks.current.onSuccess(r.credential):callbacks.current.onError?.(new Error('No Google credential returned')),auto_select:false,cancel_on_tap_outside:true});ref.current.innerHTML='';window.google.accounts.id.renderButton(ref.current,{theme:'filled_black',size:'large',text,shape:'rectangular',logo_alignment:'left',width:Math.min(ref.current.clientWidth||320,400)});setState('ready');};
  timer=setInterval(render,200);timeout=setTimeout(()=>{clearInterval(timer);setState('unavailable');},12000);render();return()=>{clearInterval(timer);clearTimeout(timeout);};
 },[text]);
 return <div className="google-auth"><div ref={ref} style={{opacity:disabled ? .55 : 1,pointerEvents:disabled?'none':'auto'}} aria-disabled={disabled||undefined}/>{state==='loading'&&<p role="status" className="muted">Loading Google sign-in…</p>}{state==='unavailable'&&<p role="alert" className="error-state">Google sign-in is currently unavailable. Reload the page to retry.</p>}</div>;
}
