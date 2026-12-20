import 'dotenv/config';
import {bootstrapAdmin} from './services/adminBootstrap.js';
import {initializeCategories} from './services/categoryCatalog.js';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import {createServer} from 'node:http';
import {pathToFileURL,fileURLToPath} from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
import mongoose from 'mongoose';
import connectDB from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import workerRoutes from './routes/workerRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import bookingRoutes from './routes/bookingRoutes.js';
import reviewRoutes from './routes/reviewRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import matchingRoutes from './routes/matchingRoutes.js';
import {apiLimiter} from './middleware/rateLimiter.js';
import {errorMiddleware} from './middleware/errorMiddleware.js';

export function createApp(){
  const app=express();
  const origin=process.env.CLIENT_URL||'http://localhost:5173';
  app.disable('x-powered-by');
  if(process.env.TRUST_PROXY_HOPS) app.set('trust proxy',Number(process.env.TRUST_PROXY_HOPS));
  app.use(helmet({crossOriginOpenerPolicy:{policy:'same-origin-allow-popups'},contentSecurityPolicy:{directives:{
    scriptSrc:["'self'","https://accounts.google.com","https://checkout.razorpay.com"],
    frameSrc:["'self'","https://accounts.google.com","https://*.razorpay.com"],
    connectSrc:["'self'","https://accounts.google.com","https://*.razorpay.com","https://api.bigdatacloud.net/data/reverse-geocode-client","https://api-bdc.io/data/reverse-geocode-client"],
    imgSrc:["'self'","data:","https:"],styleSrc:["'self'","'unsafe-inline'","https://accounts.google.com","https://fonts.googleapis.com"],fontSrc:["'self'","https://fonts.gstatic.com","data:"]
  }}}));
  app.use(cors({origin,credentials:true}));
  app.use(express.json({limit:'256kb',verify:(req,res,buffer)=>{
    if(req.originalUrl.split('?')[0]==='/api/v1/payments/webhook')req.rawBody=Buffer.from(buffer);
  }}));
  app.use(cookieParser());
  app.get('/api/v1/health',(req,res)=>{
    const connected=mongoose.connection.readyState===1;
    res.status(connected?200:503).json({status:connected?'success':'unavailable',database:{connected}});
  });
  app.use('/api',(req,res,next)=>{
    if(mongoose.connection.readyState!==1) return res.status(503).json({message:'Database temporarily unavailable'});
    next();
  });
  app.use('/api',apiLimiter);
  // State-changing auth endpoints accept same-site browser requests only; CLI has no Origin.
  app.use('/api/v1/auth',(req,res,next)=>{
    if(req.method!=='GET' && req.headers.origin && req.headers.origin!==origin) return res.status(403).json({message:'Origin not allowed'});
    next();
  },authRoutes);
  const routes={users:userRoutes,workers:workerRoutes,categories:categoryRoutes,bookings:bookingRoutes,reviews:reviewRoutes,notifications:notificationRoutes,payments:paymentRoutes,admin:adminRoutes,matching:matchingRoutes};
  for(const [name,router] of Object.entries(routes))app.use('/api/v1/'+name,router);
  app.use('/api',(req,res)=>res.status(404).json({message:'Endpoint not found'}));
  const staticDir=fileURLToPath(new URL('./public/',import.meta.url));
  if(fs.existsSync(path.join(staticDir,'index.html'))){
    app.use(express.static(staticDir));
    app.get('/{*splat}',(req,res)=>res.sendFile(path.join(staticDir,'index.html')));
  }
  app.use((req,res)=>res.status(404).json({message:'Endpoint not found'}));
  app.use(errorMiddleware);
  return app;
}
async function start(){
  if(!process.env.JWT_SECRET||process.env.JWT_SECRET.length<32) throw Error('JWT_SECRET must be a strong random secret');
  if(process.env.NODE_ENV==='production' && !process.env.CLIENT_URL?.startsWith('https://'))throw Error('HTTPS CLIENT_URL required in production');
  await connectDB();
  // Ensure unique/TTL indexes exist before accepting traffic, including sessions and OTP.
  await Promise.all(Object.values(mongoose.models).map(model=>model.init()));
  await initializeCategories();
  // One-time operator configuration, never issued through public signup.
  try { const status=await bootstrapAdmin(); if(status!=='disabled')console.log('Administrator bootstrap:',status); }
  catch { console.error('Administrator bootstrap refused; check configuration and existing accounts'); }
  const server=createServer(createApp());
  server.listen(process.env.PORT||5000,()=>console.log('GigMatch API listening'));
  const close=()=>server.close(async()=>{await mongoose.disconnect();process.exit(0);});
  process.once('SIGTERM',close);process.once('SIGINT',close);
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) start().catch(e=>{console.error('Startup failed:',e.name);process.exit(1);});
