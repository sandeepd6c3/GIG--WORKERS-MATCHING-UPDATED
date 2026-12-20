import Category from '../models/Category.js';

// Keep existing names and slugs stable: worker profiles refer to categoryName.
export const DEFAULT_CATEGORIES = [
  ['Home Plumbing & Repairs','plumbing','Wrench','Leaks, taps, pipes and bathroom fittings'],
  ['Electrical & Wiring','electrical','Zap','Switches, fixtures and electrical repairs'],
  ['House Cleaning & Deep Sanitize','cleaning','Sparkles','Home, kitchen and bathroom cleaning'],
  ['Carpentry & Furniture Assembly','carpentry','Hammer','Furniture repair and assembly'],
  ['Appliance Repair','appliances','Wrench','General household appliance repair'],
  ['Tutoring','tutoring','BookOpen','Academic and skills tutoring'],
  ['AC Service & Repair','ac-service','AirVent','Air conditioner cleaning and repairs'],
  ['Refrigerator Repair','refrigerator','Refrigerator','Fridge and freezer servicing'],
  ['Washing Machine Repair','washing-machine','WashingMachine','Washer installation and repair'],
  ['Water Purifier Service','water-purifier','Droplets','Filter replacement and purifier repairs'],
  ['Painting & Wall Repair','painting','Paintbrush','Interior painting and wall finishes'],
  ['Pest Control','pest-control','Bug','Residential pest management'],
  ['Home Salon & Grooming','salon','Scissors','Haircuts and personal grooming'],
  ['Beauty & Makeup','beauty','Brush','Makeup and event styling'],
  ['Computer & IT Support','computer-support','Laptop','Computer setup and troubleshooting'],
  ['Mobile Phone Repair','mobile-repair','Smartphone','Mobile device diagnostics and repair'],
  ['Moving & Packing','moving','Truck','Packing and local moving assistance'],
  ['Gardening & Landscaping','gardening','Flower2','Garden maintenance and landscaping'],
  ['Photography & Videography','photography','Camera','Event photography and video'],
  ['Fitness & Yoga Training','fitness','Dumbbell','Personal fitness and yoga sessions']
].map(([name,slug,icon,description])=>({name,slug,icon,description}));

// Add missing defaults only. Never delete categories or replace existing IDs,
// names, slugs, or custom records.
export async function initializeCategories() {
  return Category.bulkWrite(DEFAULT_CATEGORIES.map(record=>({
    updateOne:{
      filter:{$or:[{slug:record.slug},{name:record.name}]},
      update:{$setOnInsert:record},
      upsert:true
    }
  })),{ordered:false});
}
