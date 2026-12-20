import React,{useState,useEffect} from 'react';
import {useSearchParams,Link} from 'react-router-dom';
import {MapPin} from 'lucide-react';
import SearchBar from '../../components/customer/SearchBar';
import WorkerCard from '../../components/customer/WorkerCard';
import workerService from '../../services/workerService';
import categoryService from '../../services/categoryService';
import Loader from '../../components/common/Loader';
import {readServiceCity,saveServiceCity} from '../../utils/serviceLocation';

export default function FindWorkers(){
 const [params,setParams]=useSearchParams(),[workers,setWorkers]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[retry,setRetry]=useState(0);
 const [categoryName,setCategoryName]=useState('');
 const search=params.get('search')||'',location=params.has('location')?params.get('location'):readServiceCity(),category=params.get('category')||'',matching=!!(search||location);
 useEffect(()=>{
  let active=true;setCategoryName('');
  if(category)categoryService.getCategoryBySlug(category).then(c=>{if(active)setCategoryName(c?.name||'');}).catch(()=>{});
  return()=>{active=false;};
 },[category]);
 useEffect(()=>{
  let active=true;setLoading(true);setError('');
  async function fetchWorkers(){
   try{
    let result;
    if(matching){
     const response=await workerService.matchWorkers({...(search?{service:search}:{}),...(category?{category}:{}),...(location?{location}:{})});
     result=(response.matches||[]).map(m=>({...m.worker,matchScore:m.matchScore,scoreBreakdown:m.breakdown}));
    }else result=(await workerService.getWorkers({category})).data||[];
    if(active)setWorkers(result);
   }catch(e){if(active){setError(e.message);setWorkers([]);}}finally{if(active)setLoading(false);}
  }
  fetchWorkers();return()=>{active=false;};
 },[search,location,category,matching,retry]);
 function submit({search,location}){
  const next=new URLSearchParams();
  if(category)next.set('category',category);
  if(search.trim())next.set('search',search.trim());
  if(location.trim())next.set('location',location.trim());
  saveServiceCity(location);setParams(next);
 }
 function clear(){saveServiceCity('');setParams({});}
 const categoryLink='/categories'+(location?'?'+new URLSearchParams({location}):'');
 return <div className="section container">
  <div className="page-heading"><h1>Find professionals</h1><p>Compare skills, availability and rates.</p></div>
  <div className="directory-search"><SearchBar key={params.toString()} onSearch={submit} onLocationDetected={submit} initialQuery={search} initialLocation={location}/></div>
  <div className="section-head results-head"><div><h2>{categoryName||(category?'Category results':matching?'Ranked matches':'Worker directory')}</h2>
   {location&&<p className="selected-city"><MapPin size={16}/> {location}</p>}
   {!loading&&!error&&<p>{workers.length} {workers.length===1?'professional':'professionals'} found{matching?' · Ranked using skills, city, availability and ratings':''}</p>}
  </div>{(params.size>0||location)&&<button type="button" className="btn btn-outline btn-sm" onClick={clear}>Clear filters</button>}</div>
  {error?<div className="empty-state" role="alert"><h3>Unable to load workers</h3><p>{error}</p><button className="btn btn-outline" onClick={()=>setRetry(n=>n+1)}>Try again</button></div>:loading?<Loader label="Loading professionals…"/>:workers.length?<div className="results-grid">{workers.map(w=><WorkerCard key={w._id} worker={w}/>)}</div>:<div className="empty-state"><h3>{location?'No available matches in '+location:'No matching workers yet'}</h3><p>Try a different service or city, or browse another category.</p><Link className="btn btn-outline" to={categoryLink}>Browse categories</Link></div>}
 </div>;
}
