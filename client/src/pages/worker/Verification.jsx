import React,{useState,useEffect} from 'react';
import api from '../../services/api';
import {Link} from 'react-router-dom';
import {ShieldCheck,Clock,ArrowRight} from 'lucide-react';
import useAuth from '../../hooks/useAuth';
export default function WorkerVerification(){
 const {setUser}=useAuth();
 const [status,setStatus]=useState('loading'),[error,setError]=useState(''),[busy,setBusy]=useState(false),[loaded,setLoaded]=useState(false);
 async function load(){setError('');try{const r=await api.get('/workers/verification');setStatus(r.status);setLoaded(true);const account=await api.get('/auth/me');setUser(account);}catch(e){setError(e.message);setStatus('unavailable');}}
 useEffect(()=>{load();},[]);
 async function submit(){setBusy(true);setError('');try{const r=await api.post('/workers/verification/profile',{});setStatus(r.status);setUser(u=>({...u,verificationStatus:r.status,isAvailable:false}));}catch(e){setError(e.message);}finally{setBusy(false);}}
 const title={loading:'Checking status…',not_submitted:'Ready for profile review?',pending:'Review pending',approved:'Service profile approved',rejected:'Review declined',unavailable:'Unable to load status'}[status];
 return <div className="section container" style={{maxWidth:720}}><div className="page-heading"><h1>Service profile review</h1><p>A manual review of your service listing is required before customers can find you. This is not identity or background verification.</p></div><div className="card-white onboarding-note"><span className="brand-icon">{status==='pending'?<Clock size={22}/>:<ShieldCheck size={22}/>}</span><h2>{title}</h2>{error&&<p className="error-state" role="alert">{error}</p>}{status==='approved'?<><p>Your profile is visible in the directory. Turn on availability in your dashboard to receive requests.</p><Link className="btn btn-primary" to="/worker/dashboard">Go to dashboard <ArrowRight size={16}/></Link></>:status==='pending'?<><p>Your details are awaiting administrator review. You can check back here for the result. Editing submitted details requires a new request.</p><button className="btn btn-outline" onClick={load}>Refresh status</button></>:status==='not_submitted'||status==='rejected'?<><p>Complete your title, category, city, skills, experience, hourly rate and a short bio. Only saved profile details will be reviewed.</p><Link className="btn btn-outline" to="/worker/profile">Edit service profile</Link><button type="button" className="btn btn-primary" onClick={submit} disabled={busy||!loaded}>{busy?'Submitting…':'Submit for profile review'}</button></>:status==='unavailable'?<button className="btn btn-outline" onClick={load}>Try again</button>:null}</div></div>;
}
