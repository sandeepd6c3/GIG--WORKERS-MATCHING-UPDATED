import React,{useState,useEffect} from 'react';
import {useSearchParams,Link} from 'react-router-dom';
import SearchBar from '../../components/customer/SearchBar';
import WorkerCard from '../../components/customer/WorkerCard';
import workerService from '../../services/workerService';
import Loader from '../../components/common/Loader';
export default function FindWorkers(){
 const [params,setParams]=useSearchParams(),[workers,setWorkers]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[retry,setRetry]=useState(0);
 const search=params.get('search')||'',location=params.get('location')||'',category=params.get('category')||'',matching=!!(search||location);
 useEffect(()=>{let active=true;setLoading(true);setError('');
 async function fetchWorkers(){try{let result;if(matching){const response=await workerService.matchWorkers({service:search||category||'General Service',location:location||undefined});result=(response.matches||[]).map(m=>({...m.worker,matchScore:m.matchScore,scoreBreakdown:m.breakdown}));}else{result=(await workerService.getWorkers({category})).data||[];}if(active)setWorkers(result);}catch(e){if(active){setError(e.message);setWorkers([]);}}finally{if(active)setLoading(false);}}
 fetchWorkers();return()=>{active=false;};},[search,location,category,matching,retry]);
 function submit({search,location}){const next=new URLSearchParams();if(search.trim())next.set('search',search.trim());if(location.trim())next.set('location',location.trim());setParams(next);}
 return <div className="section container"><div className="page-heading"><h1>Find professionals</h1><p>Search by service or location and compare real worker profiles.</p></div><div className="directory-search"><SearchBar key={params.toString()} onSearch={submit} initialQuery={search} initialLocation={location}/></div><div className="section-head results-head"><div><h2>{matching?'Ranked matches':category?'Category results':'Worker directory'}</h2>{!loading&&!error&&<p>{workers.length} {workers.length===1?'professional':'professionals'} found{matching?' · Ranked using skills, location, availability and ratings':''}</p>}</div>{params.size>0&&<Link to="/workers" className="text-link">Clear filters</Link>}</div>{error?<div className="empty-state" role="alert"><h3>Unable to load workers</h3><p>{error}</p><button className="btn btn-outline" onClick={()=>setRetry(n=>n+1)}>Try again</button></div>:loading?<Loader label="Loading professionals…"/>:workers.length?<div className="results-grid">{workers.map(w=><WorkerCard key={w._id} worker={w}/>)}</div>:<div className="empty-state"><h3>No matching workers yet</h3><p>Try a different service or location, or browse all categories.</p><Link className="btn btn-outline" to="/categories">Browse categories</Link></div>}</div>;
}
