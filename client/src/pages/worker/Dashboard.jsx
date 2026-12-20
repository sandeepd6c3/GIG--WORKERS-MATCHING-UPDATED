import React, { useState, useEffect } from 'react';
import AvailabilityToggle from '../../components/worker/AvailabilityToggle';
import {Link} from 'react-router-dom';
import BookingCard from '../../components/worker/BookingCard';
import bookingService from '../../services/bookingService';
import useAuth from '../../hooks/useAuth';
import Loader from '../../components/common/Loader';
import api from '../../services/api';

const WorkerDashboard = () => {
  const {user,setUser}=useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,setError]=useState('');

  const fetchBookings = () => {
    bookingService.getMyBookings()
      .then(res => setBookings(res)).catch(e=>setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchBookings();
    let active=true;api.get('/auth/me').then(u=>{if(active)setUser(u);}).catch(e=>{if(active)setError(e.message);});
    return()=>{active=false;};
  }, []);

  const handleStatusUpdate = async (id, status) => {
    try {const updated=await bookingService.updateBookingStatus(id,status);setBookings(prev=>prev.map(b=>b._id===id?updated:b));}catch(e){alert(e.message);}
  };

  if (error) return <div className="section container"><p role="alert" className="error-state">{error}</p><button className="btn btn-outline" onClick={()=>window.location.reload()}>Try again</button></div>;
  if (loading) return <Loader label="Loading worker portal..." />;

  return (
    <div className="section container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '2.2rem', marginBottom: '0.3rem' }}>Worker Dashboard</h1>
          <p style={{ color: 'var(--text-muted)' }}>Manage incoming job requests, service profile and availability</p>
        </div>
        {user?.isVerified&&<AvailabilityToggle initialAvailable={user?.isAvailable===true} />}
      </div>

      {!user?.isVerified&&<div className="card-white onboarding-note"><h3>Complete your service profile</h3><p>Your profile is not public until an admin approves your service profile.</p><Link to="/worker/profile" className="btn btn-primary btn-sm">Edit service profile</Link><Link to="/worker/verification" className="btn btn-outline btn-sm">Request profile review</Link></div>}
      <div className="dashboard-stats">{[['New requests',bookings.filter(b=>b.status==='pending').length],['Active jobs',bookings.filter(b=>['accepted','in_progress'].includes(b.status)).length],['Completed jobs',bookings.filter(b=>b.status==='completed').length]].map(([label,n])=><div className="card-white" key={label}><p>{label}</p><h2>{n}</h2></div>)}</div>

      <div style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ fontSize: '1.4rem', marginBottom: '1rem' }}>Recent Job Requests</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {!bookings.length&&<div className="empty-state">No job requests yet.</div>}
          {bookings.slice(0,5).map(b => (
            <BookingCard key={b._id} booking={b} onStatusUpdate={handleStatusUpdate} />
          ))}
        </div>
      </div>
    </div>
  );
};

export default WorkerDashboard;
