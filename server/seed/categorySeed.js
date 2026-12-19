import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import Category from '../models/Category.js';
const categories=[
  {name:'Home Plumbing & Repairs',slug:'plumbing',icon:'Wrench'},
  {name:'Electrical & Wiring',slug:'electrical',icon:'Zap'},
  {name:'House Cleaning & Deep Sanitize',slug:'cleaning',icon:'Sparkles'},
  {name:'Carpentry & Furniture Assembly',slug:'carpentry',icon:'Hammer'},
  {name:'Appliance Repair',slug:'appliances',icon:'Wrench'},
  {name:'Tutoring',slug:'tutoring',icon:'BookOpen'}
];
try{await connectDB();await Category.init();for(const record of categories)await Category.updateOne({slug:record.slug},{$setOnInsert:record},{upsert:true});console.log('Service categories initialized');}catch(e){console.error('Seed failed:',e.name);process.exitCode=1;}finally{await mongoose.disconnect();}
