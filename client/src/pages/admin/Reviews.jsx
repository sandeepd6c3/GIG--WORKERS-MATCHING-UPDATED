import React,{useEffect,useState} from 'react';
import Sidebar from '../../components/admin/Sidebar';
import AdminNavbar from '../../components/admin/AdminNavbar';
import DataTable from '../../components/admin/DataTable';
import api from '../../services/api';
export default function AdminReviews(){const [rows,setRows]=useState([]),[error,setError]=useState('');
useEffect(()=>{api.get('/admin/reviews').then(setRows).catch(e=>setError(e.message));},[]);
return <><AdminNavbar/><div style={{display:'flex'}}><Sidebar/><main className="section container"><h1>Reviews</h1>{error?<p role="alert">{error}</p>:<DataTable data={rows} columns={[{header:'Customer',accessor:'customerName'},{header:'Rating',accessor:'rating'},{header:'Review',accessor:'comment'}]} emptyMessage="No reviews"/>}</main></div></>}
