import React,{useState} from 'react';
import {Link,useNavigate,useSearchParams} from 'react-router-dom';
import {Briefcase,UserRound} from 'lucide-react';
import useAuth from '../../hooks/useAuth';
import GoogleAuthButton from '../../components/auth/GoogleAuthButton';
export default function Register(){
 const {loginWithGoogle}=useAuth(),navigate=useNavigate(),[params]=useSearchParams();
 const [role,setRole]=useState(params.get('role')==='worker'?'worker':'customer'),[busy,setBusy]=useState(false),[error,setError]=useState('');
 async function signup(credential){setBusy(true);setError('');try{const r=await loginWithGoogle({credential,role});navigate(r.user?.role==='worker'?'/worker/profile':r.user?.role==='admin'?'/admin/dashboard':'/workers',{replace:true});}catch(e){setError(e.message);}finally{setBusy(false);}}
 return <div className="auth-shell"><section className="auth-intro"><img className="gm-logo" src="/gm-logo.png" width="44" height="36" alt=""/><h1>Get started with GigMatch.</h1><p>Find a professional or build your own service profile.</p></section><section className="card-white auth-card"><h2>Create an account</h2><p className="muted">Choose how you want to use GigMatch.</p><div className="role-options" role="group" aria-label="Account type">{[['customer',UserRound,'Hire a worker','Search and request services'],['worker',Briefcase,'Offer services','Create a professional profile']].map(([value,Icon,title,desc])=><button type="button" key={value} disabled={busy} className={'role-option '+(role===value?'selected':'')} aria-pressed={role===value} onClick={()=>setRole(value)}><Icon size={23}/><span><strong>{title}</strong><small>{desc}</small></span></button>)}</div>{error&&<p className="error-state" role="alert">{error}</p>}<GoogleAuthButton text="signup_with" onSuccess={signup} onError={e=>setError(e.message)} disabled={busy}/><p className="auth-bottom">Already registered? <Link to="/login">Sign in</Link></p></section></div>;
}
