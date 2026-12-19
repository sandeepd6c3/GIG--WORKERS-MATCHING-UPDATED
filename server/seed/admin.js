import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import User from '../models/User.js';
const email=process.env.ADMIN_EMAIL?.trim().toLowerCase(),password=process.env.ADMIN_PASSWORD;
try{
  if(!email||!/^\S+@\S+\.\S+$/.test(email)||!password||password.length<16||Buffer.byteLength(password)>72)throw Error('Set ADMIN_EMAIL and a strong 16+ character ADMIN_PASSWORD (max 72 bytes)');
  await connectDB();await User.init();
  if(await User.exists({email}))throw Error('Account already exists; no implicit role escalation');
  await User.create({email,password,name:'Platform administrator',role:'admin',isActive:true});
  console.log('Administrator created. Remove ADMIN_PASSWORD from your environment now.');
}catch(e){console.error('Admin setup failed:',e.message);process.exitCode=1;}finally{await mongoose.disconnect();}
