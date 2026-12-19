import React, { useState, useEffect } from 'react';
import AvailabilityToggle from '../../components/worker/AvailabilityToggle';
import EarningsCard from '../../components/worker/EarningsCard';
import BookingCard from '../../components/worker/BookingCard';
import bookingService from '../../services/bookingService';
import useAuth from '../../hooks/useAuth';
import Loader from '../../components/common/Loader';

const WorkerDashboard = () => {
  const {user}=useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchBookings = () => {
    bookingService.getMyBookings()
      .then(res => setBookings(res)).catch(e=>alert(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const handleStatusUpdate = async (id, status) => {
    try {const updated=await bookingService.updateBookingStatus(id,status);setBookings(prev=>prev.map(b=>b._id===id?updated:b));}catch(e){alert(e.message);}
  };

  if (loading) return <Loader label="Loading worker portal..." />;

  return (
    <div className="section container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '2.2rem', marginBottom: '0.3rem' }}>Worker Dashboard</h1>
          <p style={{ color: 'var(--text-muted)' }}>Manage incoming job requests, service availability & earnings</p>
        </div>
        <AvailabilityToggle initialAvailable={user?.isAvailable===true} />
      </div>

      <EarningsCard totalEarnings={bookings.filter(b=>b.paymentStatus==='completed').reduce((sum,b)=>sum+b.totalAmount,0)} completedJobs={bookings.filter(b=>b.status==='completed').length} pendingPayout={bookings.filter(b=>b.status==='completed'&&b.paymentStatus!=='completed').reduce((sum,b)=>sum+b.totalAmount,0)} />

      <div style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ fontSize: '1.4rem', marginBottom: '1rem' }}>Recent Job Requests</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {bookings.map(b => (
            <BookingCard key={b._id} booking={b} onStatusUpdate={handleStatusUpdate} />
          ))}
        </div>
      </div>
    </div>
  );
};

export default WorkerDashboard;
