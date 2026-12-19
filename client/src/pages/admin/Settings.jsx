import React from 'react';
import AdminNavbar from '../../components/admin/AdminNavbar';
import Sidebar from '../../components/admin/Sidebar';
export default function AdminSettings(){return <><AdminNavbar/><div style={{display:'flex'}}><Sidebar/><main className="section container"><h1>Platform settings</h1><p>Deployment configuration is managed securely on the backend. Payment fees, provider keys, and payout policies are not editable here.</p></main></div></>}
