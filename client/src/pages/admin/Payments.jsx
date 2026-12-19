import React,{useEffect,useState} from 'react';
import Sidebar from '../../components/admin/Sidebar';
import AdminNavbar from '../../components/admin/AdminNavbar';
import DataTable from '../../components/admin/DataTable';
import api from '../../services/api';
import {formatCurrency} from '../../utils/helpers';
export default function AdminPayments(){const [rows,setRows]=useState([]),[error,setError]=useState('');
useEffect(()=>{api.get('/admin/payments').then(setRows).catch(e=>setError(e.message));},[]);
return <><AdminNavbar/><div style={{display:'flex'}}><Sidebar/><main className="section container"><h1>Customer payments</h1><p>Captured booking payments; worker settlement is not yet integrated.</p>{error?<p role="alert">{error}</p>:<DataTable data={rows} columns={[{header:'Payment ID',accessor:'paymentId'},{header:'Customer',accessor:'customerName'},{header:'Worker',accessor:'workerName'},{header:'Amount',accessor:'totalAmount',render:r=>formatCurrency(r.totalAmount)},{header:'Status',accessor:'paymentStatus'}]} emptyMessage="No captured payments"/>}</main></div></>}
