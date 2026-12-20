import React from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Users, Briefcase, Calendar, Layers, Star, CreditCard, ShieldCheck } from 'lucide-react';

const navItems = [
  ['/admin/dashboard','Overview',LayoutDashboard],
  ['/admin/users','Users',Users],
  ['/admin/workers','Workers',Briefcase],
  ['/admin/bookings','Bookings',Calendar],
  ['/admin/categories','Categories',Layers],
  ['/admin/reviews','Reviews',Star],
  ['/admin/payments','Payments',CreditCard],
  ['/admin/verification','Profile reviews',ShieldCheck],
];
export default function Sidebar() {
  const location = useLocation(), navigate = useNavigate();
  return <aside className="admin-sidebar">
    <nav className="admin-nav" aria-label="Admin sections">
      {navItems.map(([path,label,Icon]) => <NavLink key={path} to={path}><Icon size={19}/>{label}</NavLink>)}
    </nav>
    <label className="admin-nav-select">Admin section
      <select className="form-control" value={location.pathname} onChange={e => navigate(e.target.value)}>
        {navItems.map(([path,label]) => <option key={path} value={path}>{label}</option>)}
      </select>
    </label>
  </aside>;
}
