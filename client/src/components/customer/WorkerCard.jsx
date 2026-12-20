import React from 'react';
import {Link} from 'react-router-dom';
import {Star,MapPin,CheckCircle,ArrowRight} from 'lucide-react';
import {formatCurrency} from '../../utils/helpers';
export default function WorkerCard({worker:w}){
 return <article className="card-white worker-card"><div className="worker-heading"><div className="worker-avatar">{w.avatar?<img src={w.avatar} alt="" onError={e=>{e.currentTarget.hidden=true;}}/>:null}<span>{(w.name||'W')[0].toUpperCase()}</span></div><div><h3>{w.name||w.title}</h3><p>{w.title||w.categoryName}</p></div></div><div className="worker-meta">{w.isVerified&&<span className="status-verified"><CheckCircle size={15}/> Verified</span>}<span><Star size={15}/> {w.reviewsCount>0?`${w.rating??w.averageRating} (${w.reviewsCount})`:'Not rated yet'}</span><span><MapPin size={15}/> {w.location||'Location not specified'}</span></div>{w.matchScore!==undefined&&<span className="match-tag">{w.matchScore}% match score</span>}<p className="worker-bio">{w.bio||'No profile description yet.'}</p><div className="skill-list">{w.skills?.slice(0,3).map(s=><span key={s}>{s}</span>)}</div><div className="worker-bottom"><div><strong>{formatCurrency(w.hourlyRate)}</strong><small>/hr · {w.isAvailable?'Available':'Unavailable'}</small></div><Link to={'/workers/'+w._id} className="btn btn-outline btn-sm">View profile <ArrowRight size={15}/></Link></div></article>;
}
