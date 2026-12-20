import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, Bell, LogOut, Home, Search, LayoutGrid, CalendarDays, UserRound, BriefcaseBusiness, ClipboardCheck, Star, LayoutDashboard } from 'lucide-react';
import useAuth from '../../hooks/useAuth';
import { useNotification } from '../../context/NotificationContext';

const roleLinks = {
  customer: [['/workers','Find workers',Search],['/categories','Categories',LayoutGrid],['/my-bookings','My bookings',CalendarDays]],
  worker: [['/worker/dashboard','Dashboard',LayoutDashboard],['/worker/bookings','Jobs',BriefcaseBusiness],['/worker/profile','Service profile',UserRound],['/worker/reviews','Reviews',Star],['/worker/verification','Profile review',ClipboardCheck]],
  admin: [['/admin/dashboard','Admin dashboard',LayoutDashboard]],
  guest: [['/workers','Find workers',Search],['/categories','Categories',LayoutGrid]]
};
const shortcuts = {
  guest: [['/','Home',Home],['/workers','Search',Search],['/categories','Services',LayoutGrid],['/login','Sign in',UserRound]],
  customer: [['/','Home',Home],['/workers','Search',Search],['/my-bookings','Bookings',CalendarDays],['/profile','Account',UserRound]],
  worker: [['/worker/dashboard','Dashboard',LayoutDashboard],['/worker/bookings','Jobs',BriefcaseBusiness],['/worker/profile','Profile',UserRound],['/worker/verification','Review',ClipboardCheck]]
};
export default function Navbar() {
  const { user, loading, logout } = useAuth();
  const { unreadCount } = useNotification();
  const [open,setOpen] = useState(false), [busy,setBusy] = useState(false);
  const toggle = useRef(null);
  const location = useLocation(), navigate = useNavigate();
  useEffect(() => setOpen(false), [location.pathname, location.search]);
  useEffect(() => {
    if (!open) return;
    const escape = e => { if (e.key === 'Escape') { setOpen(false); toggle.current?.focus(); } };
    document.addEventListener('keydown', escape);
    return () => document.removeEventListener('keydown', escape);
  }, [open]);
  const role = user?.role || 'guest', links = roleLinks[role] || roleLinks.guest;
  const home = role === 'worker' ? '/worker/dashboard' : role === 'admin' ? '/admin/dashboard' : '/';
  const notice = role === 'worker' ? '/worker/notifications' : '/notifications';
  const showTabs = !loading && shortcuts[role] && !['/login','/register'].includes(location.pathname);
  async function signOut() {
    setBusy(true);
    try { await logout(); navigate('/login'); }
    finally { setBusy(false); setOpen(false); }
  }
  const notification = user && role !== 'admin' && <Link className="nav-icon" to={notice} aria-label={`Notifications, ${unreadCount || 0} unread`}><Bell size={20}/>{unreadCount > 0 && <span className="unread">{unreadCount > 99 ? '99+' : unreadCount}</span>}</Link>;
  const account = user && role === 'customer' && <Link className="account-pill" to="/profile"><span className="avatar-initial">{user.name?.[0]?.toUpperCase() || 'U'}</span><span>{user.name || 'Profile'}</span></Link>;
  const controls = user ? <button className="btn btn-outline btn-sm" onClick={signOut} disabled={busy}><LogOut size={16}/> Sign out</button> : !loading && <><Link className="btn btn-outline btn-sm" to="/login">Sign in</Link><Link className="btn btn-primary btn-sm" to="/register">Join GigMatch</Link></>;
  return <>
    <header className="site-header">
      <nav className="container nav-row" aria-label="Main navigation">
        <Link className="brand" to={home}><img className="gm-logo" src="/gm-logo.png" width="44" height="36" alt=""/>Gig<span>Match</span></Link>
        <div className="nav-links">{links.map(([to,label]) => <NavLink key={to} to={to}>{label}</NavLink>)}</div>
        <div className="nav-actions">{notification}{account}{controls}</div>
        <div className="mobile-header-actions">
          {notification}
          <button ref={toggle} className="nav-toggle" type="button" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls={open ? 'mobile-navigation' : undefined} onClick={() => setOpen(v => !v)}>{open ? <X/> : <Menu/>}</button>
        </div>
      </nav>
      {open && <nav id="mobile-navigation" className="mobile-nav container" aria-label="Mobile menu">
        {links.map(([to,label,Icon]) => <NavLink key={to} to={to}><Icon size={19}/>{label}</NavLink>)}
        <div className="mobile-actions">{account}{controls}</div>
      </nav>}
    </header>
    {showTabs && <nav className="mobile-tabbar" aria-label="Quick navigation">
      {shortcuts[role].map(([to,label,Icon]) => <NavLink key={to} to={to} end={to === '/'}><Icon size={21} strokeWidth={1.8}/><span>{label}</span></NavLink>)}
    </nav>}
  </>;
}
