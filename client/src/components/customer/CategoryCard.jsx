import React,{useState} from 'react';
import {Link} from 'react-router-dom';
import {ArrowUpRight,BriefcaseBusiness} from 'lucide-react';

const groups={
  'Home services':['cleaning','electrical','plumbing','carpentry','painting','gardening','pest-control','moving'],
  'Appliance care':['ac-service','appliances','washing-machine','refrigerator','water-purifier'],
  'Personal care':['beauty','salon','fitness'],
  'Tech & learning':['computer-support','mobile-repair','tutoring','photography']
};
const photos=Object.values(groups).flat();
const titles={
  'cleaning':'Home cleaning',electrical:'Electrical work',plumbing:'Plumbing',carpentry:'Carpentry',
  painting:'Painting & walls',gardening:'Gardening','pest-control':'Pest control',moving:'Packing & moving',
  'ac-service':'AC service',appliances:'Appliance repair','washing-machine':'Washing machines',
  refrigerator:'Refrigerators','water-purifier':'Water purifiers',beauty:'Beauty & makeup',
  salon:'Salon & grooming',fitness:'Fitness & yoga','computer-support':'Computer support',
  'mobile-repair':'Phone repair',tutoring:'Tutoring',photography:'Photography'
};

export function ServiceCatalog({categories,location=''}) {
  const [group,setGroup]=useState('All services');
  const filtered=group==='All services'?categories:categories.filter(c=>groups[group].includes(c.slug));
  const order=slug=>photos.includes(slug)?photos.indexOf(slug):photos.length;
  return <>
    <div className="service-groups" role="group" aria-label="Service groups">
      {['All services',...Object.keys(groups)].map(label=><button key={label} type="button"
        aria-pressed={group===label} onClick={()=>setGroup(label)}>{label}</button>)}
    </div>
    {filtered.length?<div className="category-grid service-catalog">
      {[...filtered].sort((a,b)=>order(a.slug)-order(b.slug)).map(c=><CategoryCard key={c._id||c.id} category={c} location={location}/>)}
    </div>:<p className="empty-state">No services in this group.</p>}
  </>;
}

export default function CategoryCard({category,location=''}) {
  const [failed,setFailed]=useState(false);
  const params=new URLSearchParams({category:category.slug||category.name.toLowerCase()});
  if(location.trim())params.set('location',location.trim());
  return <Link to={'/workers?'+params} className="category-card" title={category.name}>
    <div className="service-photo">
      {!failed&&photos.includes(category.slug)
        ?<img src={'/services/'+category.slug+'.webp'} width="560" height="360" alt="" loading="lazy" decoding="async" onError={()=>setFailed(true)}/>
        :<BriefcaseBusiness size={32} aria-hidden="true"/>}
    </div>
    <div className="service-caption"><h3>{titles[category.slug]||category.name}</h3><ArrowUpRight size={17} aria-hidden="true"/></div>
  </Link>;
}
