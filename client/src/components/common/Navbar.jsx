import React, {useEffect,useState} from 'react';
import {Link,NavLink,useLocation,useNavigate} from 'react-router-dom';
import {ShieldCheck, Menu, X, Bell, LogOut} from 'lucide-react';
import useAuth from '../../hooks/useAuth';
import {useNotification} from '../../context/NotificationContext';
export const roleLinks={
  customer:[['/workers','Find workers'],['/categories','Categories'],['/my-bookings','My bookings']],
  worker:[['/worker/dashboard','Dashboard'],['/worker/bookings','Jobs'],['/worker/profile','Service profile'],['/worker/reviews','Reviews'],['/worker/verification','Profile review']],
  admin:[['/admin/dashboard','Admin dashboard']],
  guest:[['/workers','Find workers'],['/categories','Categories']]
};
export default function Navbar(){
 const {user,loading,logout}=useAuth(),{unreadCount}=useNotification();
 const [open,setOpen]=useState(false),[busy,setBusy]=useState(false);
 const location=useLocation(),navigate=useNavigate();
 useEffect(()=>setOpen(false),[location.pathname,location.search]);
 const role=user?.role||'guest', links=roleLinks[role]||roleLinks.guest;
 const home=role==='worker'?'/worker/dashboard':role==='admin'?'/admin/dashboard':'/';
 const profile=role==='worker'?'/worker/profile':'/profile';
 const notice=role==='worker'?'/worker/notifications':'/notifications';
 async function signOut(){setBusy(true);try{await logout();navigate('/login');}finally{setBusy(false);setOpen(false);}}
 const controls=<>{user?<>
 {role!=='admin'&&<Link className="nav-icon" to={notice} aria-label={`Notifications, ${unreadCount||0} unread`}><Bell size={19}/>{unreadCount>0&&<span className="unread">{unreadCount}</span>}</Link>}
 {role==='customer'&&<Link className="account-pill" to={profile}><span className="avatar-initial">{user.name?.[0]?.toUpperCase()||'U'}</span><span>{user.name||'Profile'}</span></Link>}
 <button className="btn btn-outline btn-sm" onClick={signOut} disabled={busy}><LogOut size={16}/> Sign out</button>
 </>:!loading&&<><Link className="btn btn-outline btn-sm" to="/login">Sign in</Link><Link className="btn btn-primary btn-sm" to="/register">Join GigMatch</Link></>}</>;
 return <header className="site-header"><nav className="container nav-row" aria-label="Main navigation"><Link className="brand" to={home}><span className="brand-icon"><ShieldCheck size={23}/></span>Gig<span>Match</span></Link><div className="nav-links">{links.map(([to,label])=><NavLink key={to} to={to}>{label}</NavLink>)}</div><div className="nav-actions">{controls}</div><button className="nav-toggle" aria-label={open?'Close menu':'Open menu'} aria-expanded={open} aria-controls="mobile-navigation" onClick={()=>setOpen(!open)}>{open?<X/>:<Menu/>}</button></nav>{open&&<div id="mobile-navigation" className="mobile-nav container">{links.map(([to,label])=><NavLink key={to} to={to}>{label}</NavLink>)}<div className="mobile-actions">{controls}</div></div>}</header>;
}
