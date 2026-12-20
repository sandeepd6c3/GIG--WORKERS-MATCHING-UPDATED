import React,{useState,useEffect} from 'react';
import {useSearchParams,useNavigate} from 'react-router-dom';
import {MapPin,Search} from 'lucide-react';
import CategoryCard from '../../components/customer/CategoryCard';
import categoryService from '../../services/categoryService';
import Loader from '../../components/common/Loader';
import {readServiceCity} from '../../utils/serviceLocation';

export default function Categories(){
 const [params]=useSearchParams(),navigate=useNavigate();
 const city=params.get('location')||readServiceCity();
 const [categories,setCategories]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[retry,setRetry]=useState(0),[query,setQuery]=useState('');
 useEffect(()=>{let active=true;setLoading(true);setError('');categoryService.getCategories().then(r=>active&&setCategories(r)).catch(e=>active&&setError(e.message)).finally(()=>active&&setLoading(false));return()=>{active=false;};},[retry]);
 const visible=categories.filter(c=>[c.name,c.description].some(v=>v?.toLowerCase().includes(query.trim().toLowerCase())));
 return <div className="section container catalog-page">
  <div className="page-heading"><h1>Service categories</h1><p>Search by service or select a category to see local professionals.</p>{city&&<p className="selected-city"><MapPin size={16}/> {city} <button className="text-button" onClick={()=>navigate('/workers')}>Change city</button></p>}</div>
  <div className="catalog-toolbar"><label className="category-filter"><Search size={19}/><input value={query} onChange={e=>setQuery(e.target.value)} type="search" aria-label="Filter service categories" placeholder="Find a service"/></label>{!loading&&!error&&<span>{visible.length} services</span>}</div>
  {loading?<Loader label="Loading categories…"/>:error?<div role="alert" className="empty-state"><h3>Categories unavailable</h3><p>{error}</p><button className="btn btn-outline" onClick={()=>setRetry(n=>n+1)}>Try again</button></div>:visible.length?<div className="category-grid service-catalog">{visible.map(c=><CategoryCard key={c.id||c._id} category={c} location={city}/>)}</div>:<div className="empty-state">No categories match your search.</div>}
 </div>;
}
