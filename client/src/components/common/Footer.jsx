import React from 'react';
import {Link} from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
export default function Footer(){
 const {user}=useAuth();
 return <footer className="site-footer"><div className="container footer-row"><div><Link className="brand" to="/"><img className="gm-logo" src="/gm-logo.png" width="44" height="36" alt=""/>Gig<span>Match</span></Link></div><nav aria-label="Footer"><Link to="/workers">Find workers</Link><Link to="/categories">Categories</Link>{!user&&<Link to="/register?role=worker">Join as a worker</Link>}</nav><small>© {new Date().getFullYear()} GigMatch</small></div></footer>;
}
