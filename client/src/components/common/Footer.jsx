import React from 'react';
import {Link} from 'react-router-dom';
import {ShieldCheck} from 'lucide-react';
import useAuth from '../../hooks/useAuth';
export default function Footer(){
 const {user}=useAuth();
 return <footer className="site-footer"><div className="container footer-row"><div><Link className="brand" to="/"><span className="brand-icon"><ShieldCheck size={20}/></span>Gig<span>Match</span></Link><p>Local skills. Clear service details. Better matches.</p></div><nav aria-label="Footer"><Link to="/workers">Find workers</Link><Link to="/categories">Categories</Link>{!user&&<Link to="/register?role=worker">Join as a worker</Link>}</nav><small>© {new Date().getFullYear()} GigMatch</small></div></footer>;
}
