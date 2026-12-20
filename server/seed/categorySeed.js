import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import Category from '../models/Category.js';
import {initializeCategories} from '../services/categoryCatalog.js';
try {
  await connectDB();
  await Category.init();
  await initializeCategories();
  console.log('Service categories initialized');
} catch(e) {
  console.error('Seed failed:',e.name);
  process.exitCode=1;
} finally {
  await mongoose.disconnect();
}
