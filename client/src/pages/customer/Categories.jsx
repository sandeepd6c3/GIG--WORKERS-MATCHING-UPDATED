import React,{useState,useEffect} from 'react';
import CategoryCard from '../../components/customer/CategoryCard';
import categoryService from '../../services/categoryService';
import Loader from '../../components/common/Loader';
export default function Categories(){
 const [categories,setCategories]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[retry,setRetry]=useState(0);
 useEffect(()=>{let active=true;setLoading(true);setError('');categoryService.getCategories().then(r=>active&&setCategories(r)).catch(e=>active&&setError(e.message)).finally(()=>active&&setLoading(false));return()=>{active=false;};},[retry]);
 return <div className="section container"><div className="page-heading"><h1>Service categories</h1><p>Select a service to see professionals in that category.</p></div>{loading?<Loader label="Loading categories…"/>:error?<div role="alert" className="empty-state"><h3>Categories unavailable</h3><p>{error}</p><button className="btn btn-outline" onClick={()=>setRetry(n=>n+1)}>Try again</button></div>:categories.length?<div className="category-grid">{categories.map(c=><CategoryCard key={c.id||c._id} category={c}/>)}</div>:<div className="empty-state">No categories available yet.</div>}</div>;
}
