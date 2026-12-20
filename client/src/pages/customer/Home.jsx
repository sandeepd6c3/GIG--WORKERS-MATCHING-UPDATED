import React,{useState,useEffect} from 'react';
import {Link,useNavigate} from 'react-router-dom';
import {ArrowRight, Search, CalendarCheck, UsersRound, SlidersHorizontal} from 'lucide-react';
import SearchBar from '../../components/customer/SearchBar';
import CategoryCard from '../../components/customer/CategoryCard';
import WorkerCard from '../../components/customer/WorkerCard';
import categoryService from '../../services/categoryService';
import workerService from '../../services/workerService';
import useAuth from '../../hooks/useAuth';
export default function Home(){
 const navigate=useNavigate(),{user}=useAuth();
 const [categories,setCategories]=useState(null),[workers,setWorkers]=useState(null),[errors,setErrors]=useState({});
 useEffect(()=>{let active=true;categoryService.getCategories().then(r=>active&&setCategories(r.slice(0,8))).catch(()=>active&&setErrors(e=>({...e,categories:true})));workerService.getWorkers().then(r=>active&&setWorkers((r.data||[]).slice(0,3))).catch(()=>active&&setErrors(e=>({...e,workers:true})));return()=>{active=false;};},[]);
 function search({search,location}){const p=new URLSearchParams();if(search.trim())p.set('search',search.trim());if(location.trim())p.set('location',location.trim());navigate('/workers'+(p.size?'?'+p:''));}
 return <>
 <section className="market-hero"><div className="container hero-grid"><div className="hero-content"><h1>Find the right local professional<span>.</span></h1><p>Search by service and location, compare worker profiles and request a booking that fits your needs.</p><SearchBar onSearch={search}/><div className="hero-links"><Link to="/categories">Explore services <ArrowRight size={16}/></Link>{!user&&<Link to="/register?role=worker">Offer your services <ArrowRight size={16}/></Link>}</div></div><div className="hero-guide"><div className="guide-label">How it works</div>{[[Search,'Find your service','Search for a skill or location.'],[SlidersHorizontal,'Compare matches','Review skills, rates and availability.'],[CalendarCheck,'Request a booking','Choose a date and wait for acceptance.']].map(([Icon,title,desc])=><div className="guide-item" key={title}><span><Icon size={22}/></span><div><h3>{title}</h3><p>{desc}</p></div></div>)}</div></div></section>
 <section className="section container"><div className="section-head"><div><h2>Browse services</h2><p>Choose a category to explore professionals.</p></div><Link className="text-link" to="/categories">All categories <ArrowRight size={17}/></Link></div>{errors.categories?<div className="empty-state" role="alert">Categories could not be loaded. <Link to="/categories">Try again</Link></div>:categories===null?<div className="empty-state" role="status">Loading services…</div>:categories.length?<div className="category-grid">{categories.map(c=><CategoryCard key={c._id||c.id} category={c}/>)}</div>:<div className="empty-state">No service categories are available yet.</div>}</section>
 <section className="section section-tinted"><div className="container"><div className="section-head"><div><h2>Explore professionals</h2><p>Discover approved service profiles and their hourly rates.</p></div><Link className="text-link" to="/workers">View directory <ArrowRight size={17}/></Link></div>{errors.workers?<div className="empty-state" role="alert">Worker profiles could not be loaded. <Link to="/workers">Try again</Link></div>:workers===null?<div className="empty-state" role="status">Loading professionals…</div>:workers.length?<div className="results-grid">{workers.map(w=><WorkerCard key={w._id} worker={w}/>)}</div>:<div className="empty-state"><UsersRound size={32}/><h3>No approved professionals listed yet</h3><p>Check the directory as new workers become available.</p></div>}</div></section>
 </>;
}
