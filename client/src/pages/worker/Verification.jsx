import React,{useState,useEffect} from 'react';
import api from '../../services/api';
const WorkerVerification=()=>{
 const [status,setStatus]=useState('loading'),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 useEffect(()=>{api.get('/workers/verification').then(r=>setStatus(r.status)).catch(e=>{setError(e.message);setStatus('unavailable');});},[]);
 async function submit(e){e.preventDefault();setBusy(true);setError('');try{
  const data=new FormData(e.currentTarget);
  const result=await api.post('/workers/verification',data,{headers:{'Content-Type':'multipart/form-data'}});
  setStatus(result.status);
 }catch(e){setError(e.message);}finally{setBusy(false);}}
 return <div className="section container" style={{maxWidth:620}}><h1>Worker verification</h1>
 <p>Submit proof of identity and professional certification for manual review. Your documents are encrypted and accessible only to authorized reviewers; submitted documents are removed after review or expiry.</p>
 <div className="card-white" style={{padding:'2rem',marginTop:'1rem'}}>
 {error&&<p role="alert">{error}</p>}
 {status==='loading'?<p>Loading…</p>:status==='pending'?<p>Documents submitted for review.</p>:status==='approved'?<p>Verified worker</p>:status==='unavailable'?<p>Verification is unavailable. Try again later.</p>:
 <form onSubmit={submit} style={{display:'grid',gap:'1rem'}}>
 <label>Identity proof<input name="identity" className="form-control" type="file" accept=".pdf,.jpg,.jpeg,.png" required/></label>
 <label>Trade certificate<input name="certificate" className="form-control" type="file" accept=".pdf,.jpg,.jpeg,.png" required/></label>
 <small>PDF, JPG or PNG; maximum 2 MB each.</small>
 <button className="btn btn-primary" disabled={busy}>{busy?'Submitting…':'Submit for verification'}</button>
 </form>}</div></div>;
};
export default WorkerVerification;
