import React, { useState, useEffect } from 'react';
import {Link} from 'react-router-dom';
import categoryService from '../../services/categoryService';
import useAuth from '../../hooks/useAuth';
import api from '../../services/api';
import { Save, User, ShieldCheck, Briefcase } from 'lucide-react';

const WorkerProfile = () => {
  const { user, setUser } = useAuth();
  const [formData, setFormData] = useState({
    title: user?.title || '',
    categoryName:user?.categoryName||'', experienceYears:user?.experienceYears||0,
    hourlyRate: user?.hourlyRate || 0,
    bio: user?.bio || '',
    skills: Array.isArray(user?.skills) ? user.skills.join(', ') : (user?.skills || ''),
    location: user?.location || ''
  });
  const [saved, setSaved] = useState(false);
  const [categories,setCategories]=useState([]);
  const [busy,setBusy]=useState(false);
  useEffect(()=>{categoryService.getCategories().then(setCategories).catch(e=>setError(e.message));},[]);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (user) {
      setFormData({
        title: user.title || '',
        categoryName:user.categoryName||'', experienceYears:user.experienceYears||0,
        hourlyRate: user.hourlyRate || 0,
        bio: user.bio || '',
        skills: Array.isArray(user.skills) ? user.skills.join(', ') : (user.skills || ''),
        location: user.location || ''
      });
    }
  }, [user]);

  const handleSave = async () => {
    setError(null);setBusy(true);
    try {
      const skillsArray = typeof formData.skills === 'string'
        ? formData.skills.split(',').map(s => s.trim()).filter(Boolean)
        : formData.skills;
      const updated = await api.put('/users/profile', {
        title: formData.title,
        categoryName:formData.categoryName,experienceYears:Number(formData.experienceYears),
        hourlyRate: Number(formData.hourlyRate),
        bio: formData.bio,
        skills: skillsArray,
        location: formData.location
      });
      if (updated?._id) setUser(updated);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      setError(err.message || 'Failed to update profile');
    }finally{setBusy(false);}
  };

  return (
    <div className="section container" style={{ maxWidth: '650px' }}>
      <h1 style={{ fontSize: '2rem', marginBottom: '0.4rem', color: 'var(--text-main)' }}>Worker Public Profile</h1>
      <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>Complete your service details, then request a manual profile review. Changing reviewed details requires a new approval.</p>

      {/* Worker Identity Header Card */}
      <div className="card-white" style={{
        marginBottom: '1.5rem',
        display: 'flex',
        alignItems: 'center',
        gap: '1.25rem',
        padding: '1.5rem',
        border: '1px solid var(--border-color)',
        borderRadius: 'var(--radius)',
        background: 'var(--bg-surface)'
      }}>
        {user?.avatar ? (
          <img
            src={user.avatar}
            alt={user.name || 'Worker'}
            style={{
              width: '76px',
              height: '76px',
              borderRadius: '50%',
              objectFit: 'cover',
              border: '3px solid var(--accent-green)',
              boxShadow: '0 4px 14px rgba(16, 185, 129, 0.25)'
            }}
          />
        ) : (
          <div style={{
            width: '76px',
            height: '76px',
            borderRadius: '50%',
            background: 'linear-gradient(135deg, var(--accent-green) 0%, #059669 100%)',
            color: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '2rem',
            fontWeight: 800,
            boxShadow: '0 4px 14px rgba(16, 185, 129, 0.25)'
          }}>
            {user?.name ? user.name.charAt(0).toUpperCase() : <User size={36} />}
          </div>
        )}

        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap', marginBottom: '0.25rem' }}>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
              {user?.name || 'Worker Profile'}
            </h2>
            <span style={{
              fontSize: '0.72rem',
              background: 'var(--accent-green-soft)',
              border: '1px solid var(--accent-green-border)',
              color: 'var(--accent-green)',
              padding: '0.15rem 0.55rem',
              borderRadius: '6px',
              fontWeight: 700,
              textTransform: 'capitalize'
            }}>
              Worker Account
            </span>
          </div>

          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', margin: '0 0 0.5rem 0' }}>
            {user?.email || 'No email registered'}
          </p>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <span style={{
              fontSize: '0.75rem',
              color: user?.isVerified ? 'var(--accent-green)' : '#f59e0b',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.3rem',
              fontWeight: 600
            }}>
              {user?.isVerified ? '✓ Profile approved' : 'Not verified'}
            </span>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>•</span>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
              ₹{formData.hourlyRate}/hr
            </span>
          </div>
        </div>
      </div>

      {saved && (
        <div style={{
          background: 'var(--accent-green-soft)',
          border: '1px solid var(--accent-green-border)',
          color: 'var(--accent-green)',
          padding: '0.75rem 1rem',
          borderRadius: 'var(--radius)',
          marginBottom: '1.25rem',
          fontWeight: 600,
          fontSize: '0.9rem'
        }}>
          ✓ Worker profile changes saved!
        </div>
      )}

      {error&&<p className="error-state" role="alert">{error}</p>}
      <form onSubmit={e=>{e.preventDefault();handleSave();}} className="card-white" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div>
          <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.4rem', color: 'var(--text-main)' }}>Professional Title</label>
          <input
            type="text"
            className="form-control"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.4rem', color: 'var(--text-main)' }}>Hourly rate (₹ INR)</label>
          <input
            type="number" min="1" max="100000"
            className="form-control"
            value={formData.hourlyRate}
            onChange={(e) => setFormData({ ...formData, hourlyRate: e.target.value })}
          />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.4rem', color: 'var(--text-main)' }}>Skills (comma separated)</label>
          <input
            type="text"
            className="form-control"
            value={formData.skills}
            onChange={(e) => setFormData({ ...formData, skills: e.target.value })}
          />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.4rem', color: 'var(--text-main)' }}>Bio & Experience Summary</label>
          <textarea
            className="form-control"
            rows="4"
            value={formData.bio}
            onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
          />
        </div>

        <div style={{display:'grid',gap:'0.75rem',marginBottom:'1rem'}}><label>Service location<input className="form-control" value={formData.location} onChange={e=>setFormData({...formData,location:e.target.value})}/></label><label>Service category<select required className="form-control" value={formData.categoryName} onChange={e=>setFormData({...formData,categoryName:e.target.value})}><option value="">Choose a category</option>{categories.map(c=><option key={c._id} value={c.name}>{c.name}</option>)}</select></label><label>Years of experience<input type="number" min="0" max="60" className="form-control" value={formData.experienceYears} onChange={e=>setFormData({...formData,experienceYears:e.target.value})}/></label></div>
        <button type="submit" disabled={busy} className="btn btn-primary btn-block" style={{ padding: '0.85rem' }}>
          <Save size={18} /> {busy?"Saving…":"Save Worker Profile"}
        </button>
      </form>
      <Link className="btn btn-outline" style={{marginTop:"1rem"}} to="/worker/verification">Continue to profile review</Link>
    </div>
  );
};

export default WorkerProfile;

