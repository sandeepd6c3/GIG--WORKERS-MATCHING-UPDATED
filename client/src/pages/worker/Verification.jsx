import React,{useState,useEffect} from 'react';
import api from '../../services/api';
import {Link} from 'react-router-dom';
export default function WorkerVerification(){
 const [status,setStatus]=useState('loading'),[error,setError]=useState('');
 useEffect(()=>{let active=true;api.get('/workers/verification').then(r=>active&&setStatus(r.status)).catch(e=>{if(active){setError(e.message);setStatus('unavailable');}});return()=>{active=false;};},[]);
 return <div className="section container" style={{maxWidth:620}}><h1>Worker verification</h1><p className="muted">View the current status of your professional verification.</p><div className="card-white onboarding-note" style={{marginTop:'1rem'}}>{error?<p role="alert">{error}</p>:status==='loading'?<p role="status">Loading…</p>:status==='pending'?<p>Documents submitted for review.</p>:status==='approved'?<p>Verified worker</p>:<p>New document submissions are not currently open. You can still edit your service profile.</p>}<Link className="btn btn-outline" to="/worker/profile">Service profile</Link></div></div>;
}
