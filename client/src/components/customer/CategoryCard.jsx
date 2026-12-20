import React from 'react';
import { Link } from 'react-router-dom';
import { Wrench, Zap, Sparkles, Hammer, BookOpen, Paintbrush, Truck, Scissors, Monitor, ChevronRight } from 'lucide-react';
const Icons = { Wrench, Zap, Sparkles, Hammer, BookOpen, Paintbrush, Truck, Scissors, Monitor };

export default function CategoryCard({ category }) {
  const Icon = Icons[category.icon] || Wrench;
  return <Link to={`/workers?category=${encodeURIComponent(category.slug || category.name.toLowerCase())}`} className="category-card">
    <span className="category-icon"><Icon size={24} strokeWidth={1.75}/></span>
    <div className="category-copy"><h3>{category.name}</h3>{category.description && <p>{category.description}</p>}</div>
    <ChevronRight className="category-arrow" size={18} aria-hidden="true"/>
  </Link>;
}
