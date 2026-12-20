import React,{useState,useEffect} from 'react';
import {Link,useNavigate} from 'react-router-dom';
import {ArrowRight,Search,CalendarCheck,UsersRound,SlidersHorizontal,MapPin} from 'lucide-react';
import SearchBar from '../../components/customer/SearchBar';
import CategoryCard from '../../components/customer/CategoryCard';
import WorkerCard from '../../components/customer/WorkerCard';
import categoryService from '../../services/categoryService';
import workerService from '../../services/workerService';
import useAuth from '../../hooks/useAuth';
import {readServiceCity} from '../../utils/serviceLocation';

export default function Home(){
 const navigate=useNavigate(),{user}=useAuth();
 const [city,setCity]=useState(readServiceCity);
 const [categories,setCategories]=useState(null),[workers,setWorkers]=useState(null),[errors,setErrors]=useState({});
 useEffect(()=>{let active=true;categoryService.getCategories().then(r=>active&&setCategories(r)).catch(()=>active&&setErrors(e=>({...e,categories:true})));return()=>{active=false;};},[]);
 useEffect(()=>{
  let active=true;setWorkers(null);setErrors(e=>({...e,workers:false}));
  const request=city?workerService.matchWorkers({location:city}).then(r=>(r.matches||[]).map(m=>m.worker)):workerService.getWorkers().then(r=>r.data||[]);
  request.then(r=>active&&setWorkers(r.slice(0,3))).catch(()=>active&&setErrors(e=>({...e,workers:true})));
  return()=>{active=false;};
 },[city]);
 function search({search,location}){const p=new URLSearchParams();if(search.trim())p.set('search',search.trim());if(location.trim())p.set('location',location.trim());navigate('/workers'+(p.size?'?'+p:''));}
 const directory='/workers'+(city?'?'+new URLSearchParams({location:city}):'');
 const categoryPage='/categories'+(city?'?'+new URLSearchParams({location:city}):'');
 return <>
  <section className="market-hero"><div className="container hero-grid">
    <div className="hero-content"><h1>Find local professionals for your next job.</h1><p>Choose a service, compare professionals and request a booking in your city.</p>
      <SearchBar onSearch={search} initialLocation={city} onLocationDetected={({location})=>setCity(location)}/>
      <div className="hero-links">{!user&&<Link to="/register?role=worker">Offer your services <ArrowRight size={16}/></Link>}</div>
    </div>
    <div className="hero-guide"><h2 className="guide-label">How it works</h2>{[[Search,'Find a professional','Choose a service and city.'],[SlidersHorizontal,'Compare profiles','Check rates and availability.'],[CalendarCheck,'Request a booking','Pick a date and wait for acceptance.']].map(([Icon,title,desc])=><div className="guide-item" key={title}><span><Icon size={21}/></span><div><h3>{title}</h3><p>{desc}</p></div></div>)}</div>
  </div></section>
  <section className="section container"><div className="section-head"><div><h2>Browse services</h2>{city&&<p className="selected-city"><MapPin size={16}/> Serving {city}</p>}</div><Link className="text-link" to={categoryPage}>All categories {categories&&<span>({categories.length})</span>} <ArrowRight size={17}/></Link></div>
   {errors.categories?<div className="empty-state" role="alert">Categories could not be loaded. <Link to={categoryPage}>Try again</Link></div>:categories===null?<div className="empty-state" role="status">Loading services…</div>:categories.length?<div className="category-grid service-catalog">{categories.map(c=><CategoryCard key={c._id||c.id} category={c} location={city}/>)}</div>:<div className="empty-state">No service categories are available yet.</div>}
  </section>
  <section className="section section-tinted"><div className="container"><div className="section-head"><div><h2>{city?'Professionals in '+city:'Explore professionals'}</h2></div><Link className="text-link" to={directory}>View directory <ArrowRight size={17}/></Link></div>
   {errors.workers?<div className="empty-state" role="alert">Worker profiles could not be loaded. <Link to={directory}>Try again</Link></div>:workers===null?<div className="empty-state" role="status">Loading professionals…</div>:workers.length?<div className="results-grid">{workers.map(w=><WorkerCard key={w._id} worker={w}/>)}</div>:<div className="empty-state"><UsersRound size={32}/><h3>{city?'No available professionals in '+city:'No approved professionals listed yet'}</h3><p>Try another city or check back as workers become available.</p></div>}
  </div></section>
 </>;
}
