import React, { useEffect, useState } from 'react';
import useAuth from '../../hooks/useAuth';
import workerService from '../../services/workerService';

const AvailabilityToggle = ({ initialAvailable = true }) => {
  const {setUser}=useAuth();
  const [error,setError]=useState('');
  const [isAvailable, setIsAvailable] = useState(initialAvailable);
  const [updating, setUpdating] = useState(false);
  useEffect(()=>setIsAvailable(initialAvailable),[initialAvailable]);

  const handleToggle = async () => {
    setUpdating(true);setError('');
    try {
      const nextState = !isAvailable;
      await workerService.updateAvailability(nextState);
      setIsAvailable(nextState);setUser(u=>({...u,isAvailable:nextState}));
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div style={{
      background: isAvailable ? 'var(--accent-green-soft)' : 'var(--bg-surface)',
      border: `1px solid ${isAvailable ? 'var(--accent-green-border)' : 'var(--border-color)'}`,
      borderRadius: 'var(--radius)',
      padding: '0.75rem 1.25rem',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: '1rem',
      maxWidth: '380px',
      boxShadow: 'var(--shadow-sm)'
    }}>
      <div>
        <h4 style={{ fontSize: '0.95rem', color: 'var(--text-main)', marginBottom: '0.15rem' }}>
          {isAvailable ? '🟢 Online & Accepting Jobs' : '⚪ Offline / Unavailable'}
        </h4>
        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
          {isAvailable ? 'Accepting booking requests' : 'Not accepting booking requests'}
        </span>
      </div>

      {error&&<p role="alert">{error}</p>}
      <button
        aria-label="Accept booking requests" role="switch" aria-checked={isAvailable}
        onClick={handleToggle}
        disabled={updating}
        style={{
          width: '48px',
          height: '26px',
          borderRadius: '13px',
          background: isAvailable ? 'var(--accent-green)' : '#334155',
          border: 'none',
          cursor: 'pointer',
          position: 'relative',
          transition: 'var(--transition)',
          flexShrink: 0
        }}
      >
        <div style={{
          width: '20px',
          height: '20px',
          borderRadius: '50%',
          background: '#ffffff',
          position: 'absolute',
          top: '3px',
          left: isAvailable ? '25px' : '3px',
          transition: 'var(--transition)',
          boxShadow: '0 2px 4px rgba(0,0,0,0.4)'
        }} />
      </button>
    </div>
  );
};

export default AvailabilityToggle;

