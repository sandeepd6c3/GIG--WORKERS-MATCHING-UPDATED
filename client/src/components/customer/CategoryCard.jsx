import React from 'react';
import { Link } from 'react-router-dom';
import { Wrench,Zap,Sparkles,Hammer,BookOpen,Paintbrush,Truck,Scissors,Monitor,ChevronRight,AirVent,Refrigerator,WashingMachine,Droplets,Brush,Bug,Camera,Laptop,Flower2,Dumbbell,Smartphone } from 'lucide-react';
const Icons={Wrench,Zap,Sparkles,Hammer,BookOpen,Paintbrush,Truck,Scissors,Monitor,AirVent,Refrigerator,WashingMachine,Droplets,Brush,Bug,Camera,Laptop,Flower2,Dumbbell,Smartphone};
export default function CategoryCard({category,location=''}) {
  const Icon=Icons[category.icon]||Wrench;
  const params=new URLSearchParams({category:category.slug||category.name.toLowerCase()});
  if(location.trim())params.set('location',location.trim());
  return <Link to={'/workers?'+params} className="category-card">
    <span className="category-icon"><Icon size={24} strokeWidth={1.75}/></span>
    <div className="category-copy"><h3>{category.name}</h3>{category.description&&<p>{category.description}</p>}</div>
    <ChevronRight className="category-arrow" size={18} aria-hidden="true"/>
  </Link>;
}
