import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import {MongoMemoryReplSet} from 'mongodb-memory-server';
import {createApp} from '../server.js';
import User from '../models/User.js';
import Worker from '../models/Worker.js';
import {bootstrapAdmin} from '../services/adminBootstrap.js';
import Category from '../models/Category.js';
import {initializeCategories,DEFAULT_CATEGORIES} from '../services/categoryCatalog.js';
import Verification from '../models/Verification.js';
import Booking from '../models/Booking.js';
import RefreshSession from '../models/RefreshSession.js';
import OTPVerification from '../models/OTPVerification.js';
import BookingSlot from '../models/BookingSlot.js';
process.env.JWT_SECRET=crypto.randomBytes(32).toString('hex');
test('isolated MongoDB customer-worker lifecycle, sessions and database persistence',async(t)=>{
 // An explicitly supplied test replica set is an alternative to the local test binary.
 // A unique disposable database is always used; never connect to the application's database.
 const testUri=process.env.MONGO_TEST_URI;
 const repl=testUri?null:await MongoMemoryReplSet.create({replSet:{count:1},binary:{version:'7.0.24'}});
 const dbName='gigmatch_test_'+crypto.randomBytes(8).toString('hex');
 t.after(async()=>{
  try{if(mongoose.connection.readyState===1 && mongoose.connection.name===dbName)await mongoose.connection.dropDatabase();}
  finally{await mongoose.disconnect();if(repl)await repl.stop();}
 });
 await mongoose.connect(testUri||repl.getUri(),{dbName});
 await Promise.all(Object.values(mongoose.models).map(m=>m.init()));
 const password='test-only-Password123!';
 const customer=await User.create({name:'Test customer',email:'customer@example.test',role:'customer',password});
 const worker=await User.create({name:'Test worker',email:'worker@example.test',role:'worker',password});
 const profile=await Worker.create({userId:worker._id,isVerified:true,isAvailable:true,hourlyRate:200,title:'Electrician'});
 await t.test('operator-only administrator bootstrap is idempotent and never promotes existing users',async()=>{
  assert.equal(await bootstrapAdmin({}),'disabled');
  const env={ADMIN_EMAIL:'bootstrap@example.test',ADMIN_PASSWORD:'Strong-test-password123!'};
  await assert.rejects(bootstrapAdmin({...env,ADMIN_EMAIL:customer.email}),/cannot change/);
  assert.equal((await User.findById(customer._id)).role,'customer');
  assert.equal(await bootstrapAdmin(env),'created');
  assert.equal(await bootstrapAdmin({...env,ADMIN_PASSWORD:'Changed-test-password123!'}),'exists');
  const created=await User.findOne({email:env.ADMIN_EMAIL}).select('+password');
  assert.equal(created.role,'admin');assert.equal(await created.matchPassword(env.ADMIN_PASSWORD),true);
  assert.equal(await created.matchPassword('Changed-test-password123!'),false);
  await assert.rejects(bootstrapAdmin({...env,ADMIN_EMAIL:'second@example.test'}),/first administrator/);
 });
 const server=createApp().listen(0,'127.0.0.1');
 await new Promise((r,j)=>{server.once('listening',r);server.once('error',j);});
 t.after(()=>new Promise(r=>server.close(r)));
 const url='http://127.0.0.1:'+server.address().port+'/api/v1';
 const call=async(path,method='GET',body,token,cookie)=>{
  const response=await fetch(url+path,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{}),...(cookie?{Cookie:cookie}:{})},...(body?{body:JSON.stringify(body)}:{})});
  return {status:response.status,data:await response.json(),cookie:response.headers.get('set-cookie')};
 };
 const c=await call('/auth/login','POST',{email:customer.email,password}),w=await call('/auth/login','POST',{email:worker.email,password});
 assert.equal(c.status,200);assert.equal(w.status,200);assert.match(c.cookie,/HttpOnly/i);
 const ctoken=c.data.token, wtoken=w.data.token, cookie=c.cookie.split(';')[0];
 assert.equal((await call('/admin/stats','GET',null,ctoken)).status,403);
 await t.test('worker profile review: access, validation, stale decisions, rejection, approval and visibility',async()=>{
  const newWorker=await User.create({name:'Review worker',email:'reviewworker@example.test',emailVerifiedAt:new Date(),role:'worker',password});
  const listing=await Worker.create({userId:newWorker._id,isVerified:false,isAvailable:false});
  const admin=await User.create({name:'Test admin',email:'reviewadmin@example.test',role:'admin',password});
  const workerLogin=await call('/auth/login','POST',{email:newWorker.email,password});
  const adminLogin=await call('/auth/login','POST',{email:admin.email,password});
  assert.equal(workerLogin.status,200);assert.equal(adminLogin.status,200);
  const token=workerLogin.data.token,adminToken=adminLogin.data.token,id=String(listing._id);
  const update={title:'Test appliance technician',categoryName:'Appliance Repair',location:'Jaipur',skills:['Appliance repair'],bio:'Experienced in appliance service and repairs.',experienceYears:3,hourlyRate:300};
  await Category.create({name:update.categoryName,slug:'appliance-repair'});
  const submit=()=>call('/workers/verification/profile','POST',{},token);
  assert.equal((await call('/workers/verification/profile','POST',{},ctoken)).status,403);
  assert.equal((await submit()).status,400);
  assert.equal((await call('/workers/availability','PATCH',{isAvailable:true},token)).status,400);
  assert.equal((await call('/users/profile','PUT',update,token)).status,200);
  assert.equal((await submit()).status,201);
  assert.equal((await submit()).status,409);
  assert.equal((await call('/workers/'+id)).status,404);
  assert.equal((await call('/workers/verification','GET',null,token)).data.status,'pending');
  assert.equal((await call('/admin/verifications','GET',null,token)).status,403);
  let queue=(await call('/admin/verifications','GET',null,adminToken)).data;
  let row=queue.find(r=>r.workerName===newWorker.name);
  assert.equal(row.reviewType,'profile');assert.equal(row.profile.location,'Jaipur');
  const decide=(action)=>call('/admin/verifications/'+row._id,'PATCH',{action,profileFingerprint:row.profileFingerprint},adminToken);
  assert.equal((await call('/admin/verifications/'+row._id,'PATCH',{action:'approve',profileFingerprint:row.profileFingerprint},token)).status,403);
  assert.equal((await call('/users/profile','PUT',{location:'Kota'},token)).status,200);
  assert.equal((await decide('approve')).status,409);
  assert.equal((await call('/workers/verification','GET',null,token)).data.status,'not_submitted');
  assert.equal((await submit()).status,201);
  queue=(await call('/admin/verifications','GET',null,adminToken)).data;row=queue.find(r=>r.workerName===newWorker.name);
  assert.equal((await decide('reject')).status,200);
  assert.equal((await call('/workers/verification','GET',null,token)).data.status,'rejected');
  assert.equal((await call('/workers/'+id)).status,404);
  assert.equal((await submit()).status,201);
  queue=(await call('/admin/verifications','GET',null,adminToken)).data;row=queue.find(r=>r.workerName===newWorker.name);
  assert.equal((await decide('approve')).status,200);
  assert.equal((await decide('approve')).status,404);
  const approved=(await call('/workers/'+id)).data;
  assert.equal(approved.isVerified,true);assert.equal(approved.isAvailable,false);assert.equal(approved.verificationMethod,'profile');assert.equal(approved.name,newWorker.name);
  assert.equal((await call('/workers/availability','PATCH',{isAvailable:true},token)).status,200);
  assert.equal((await call('/workers/'+id)).data.isAvailable,true);
  assert.equal((await call('/workers/verification','GET',null,token)).data.status,'approved');
  assert.equal((await call('/users/profile','PUT',{hourlyRate:350},token)).status,200);
  assert.equal((await call('/workers/'+id)).status,404);
  assert.equal((await call('/workers/verification','GET',null,token)).data.status,'not_submitted');
  assert.equal((await Verification.findOne({workerId:listing._id})).reviewType,'profile');
 });
 const next=await call('/auth/refresh','POST',null,null,cookie);
 assert.equal(next.status,200);assert.notEqual(next.cookie.split(';')[0],cookie);
 assert.equal((await call('/auth/refresh','POST',null,null,cookie)).status,401);
 const future=new Date(Date.now()+2*86400000).toISOString().slice(0,10);
 const b=await call('/bookings','POST',{workerId:String(profile._id),date:future,time:'10:00',hours:2,address:'Test address Jaipur',totalAmount:1,customerId:String(worker._id),status:'completed',paymentStatus:'completed'},ctoken);
 assert.equal(b.status,201);assert.equal(b.data.totalAmount,400);assert.equal(b.data.status,'pending');assert.equal(b.data.paymentStatus,'pending');assert.equal(b.data.customerId,String(customer._id));
 assert.equal((await call('/bookings/'+b.data._id+'/status','PATCH',{status:'accepted'},ctoken)).status,400);
 const overlapping=await call('/bookings','POST',{workerId:String(profile._id),date:future,time:'10:30',hours:2,address:'Another test address'},ctoken);
 assert.equal(overlapping.status,201);
 await t.test('overlapping acceptance is rejected atomically',async()=>{
  assert.equal((await call('/bookings/'+b.data._id+'/status','PATCH',{status:'accepted'},wtoken)).status,200);
  assert.equal((await call('/bookings/'+overlapping.data._id+'/status','PATCH',{status:'accepted'},wtoken)).status,409);
  assert.equal((await Booking.findById(overlapping.data._id)).status,'pending');
  assert.equal(await BookingSlot.countDocuments({bookingId:b.data._id}),4);
  assert.equal(await BookingSlot.countDocuments({bookingId:overlapping.data._id}),0);
 });
 for(const status of ['in_progress','completed'])assert.equal((await call('/bookings/'+b.data._id+'/status','PATCH',{status},wtoken)).status,200);
 assert.equal((await Booking.findById(b.data._id)).status,'completed');
 const review={workerId:String(profile._id),bookingId:b.data._id,rating:5,comment:'Test'};
 assert.equal((await call('/reviews','POST',review,ctoken)).status,201);
 assert.equal((await call('/reviews','POST',review,ctoken)).status,409);
 assert.equal((await call('/auth/logout','POST',null,null,next.cookie.split(';')[0])).status,200);
 assert.equal((await call('/auth/me','GET',null,ctoken)).status,401);
 const sessions=await RefreshSession.find({userId:customer._id}).select('+tokenHash');
 assert.equal(sessions.length,1);assert.match(sessions[0].tokenHash,/^[a-f0-9]{64}$/);

 // All external delivery/payment calls are stubbed in the test process ONLY.
 // The application still uses its real HTTP routes, database, validation and session logic.
 const realFetch=globalThis.fetch;
 const codes=new Map();
 let paymentStatus='authorized', orderRequests=0;
 process.env.EMAIL_PROVIDER='resend';
 process.env.RESEND_API_KEY='test-only-resend';
 process.env.SMS_PROVIDER='msg91';
 process.env.MSG91_AUTH_KEY='test-only-msg91';
 process.env.MSG91_TEMPLATE_ID='test-only-template';
 process.env.RAZORPAY_KEY_ID='rzp_test_integration';
 process.env.RAZORPAY_KEY_SECRET='test-only-payment-secret';
 process.env.RAZORPAY_WEBHOOK_SECRET='test-only-webhook-secret';
 t.mock.method(globalThis,'fetch',async(input,options={})=>{
  const target=String(input);
  if(target.startsWith(url+'/'))return realFetch(input,options);
  if(target==='https://api.resend.com/emails'){
   const body=JSON.parse(options.body);
   if(body.to[0]==='unavailable@example.test')return Response.json({message:'test delivery failure'},{status:503});
   codes.set(body.to[0],body.html.match(/>(\d{6})<\/span>/)[1]);
   return Response.json({id:'test-email'});
  }
  if(target.startsWith('https://control.msg91.com/api/v5/otp?')){
   const query=new URL(target).searchParams;
   codes.set(query.get('mobile').slice(2),query.get('otp'));
   return Response.json({type:'success'});
  }
  if(target==='https://api.razorpay.com/v1/orders'){
   orderRequests++;
   const body=JSON.parse(options.body);
   return Response.json({id:'order_integration',amount:body.amount,currency:body.currency});
  }
  if(target==='https://api.razorpay.com/v1/payments/pay_integration'){
   return Response.json({id:'pay_integration',order_id:'order_integration',amount:40000,currency:'INR',status:paymentStatus});
  }
  throw Error('Unexpected network destination in integration test');
 });
 const send=body=>call('/auth/otp/send','POST',body), verify=(body,otp)=>call('/auth/otp/verify','POST',{identifier:body.identifier,channel:body.channel,purpose:body.purpose,otp});
 const signup=(identifier,channel,role)=>({identifier,channel,role,purpose:'signup',name:'New test user'});
 let emailSession;
 await t.test('email signup, cooldown, hash-only storage, one-time consumption and login',async()=>{
  const body=signup('new@example.test','email','customer');
  assert.equal((await send(body)).status,200);
  const code=codes.get(body.identifier);assert.match(code,/^\d{6}$/);
  const record=await OTPVerification.findOne({identifier:body.identifier});
  assert.match(record.otpHash,/^[a-f0-9]{64}$/);assert.notEqual(record.otpHash,code);
  assert.equal((await send(body)).status,429);
  const wrong=code==='100000'?'100001':'100000';
  assert.equal((await verify(body,wrong)).status,400);
  const results=await Promise.all([verify(body,code),verify(body,code)]);
  assert.deepEqual(results.map(r=>r.status).sort(),[201,400]);
  emailSession=results.find(r=>r.status===201);
  assert.ok(emailSession.data.token);
  assert.ok((await User.findOne({email:body.identifier})).emailVerifiedAt);
  assert.equal(await Worker.countDocuments({userId:emailSession.data.user._id}),0);
  assert.equal((await verify(body,code)).status,400);
  const login={...body,purpose:'login'};
  assert.equal((await send(login)).status,200);
  assert.equal((await verify(login,codes.get(body.identifier))).status,200);
 });
 await t.test('mobile worker signup, role guard and verification eligibility',async()=>{
  const body=signup('9000000001','sms','worker');
  assert.equal((await send({...body,role:'admin'})).status,400);
  assert.equal((await send(body)).status,200);
  const result=await verify(body,codes.get(body.identifier));
  assert.equal(result.status,201);
  const user=await User.findById(result.data.user._id);
  const w=await Worker.findOne({userId:user._id});
  assert.ok(user.phoneVerifiedAt);assert.equal(w.isVerified,false);assert.equal(w.isAvailable,false);
  const match=await call('/matching/workers','POST',{service:'Electrician'});
  assert.equal(match.status,200);
  assert.ok(match.data.matches.some(m=>m.worker._id===String(profile._id)));
  assert.ok(match.data.matches.every(m=>m.worker._id!==String(w._id)));
  assert.equal((await call('/bookings/'+b.data._id+'/status','PATCH',{status:'cancelled'},result.data.token)).status,403);
 });
 await t.test('OTP attempts, expiry and provider failure cannot create accounts',async()=>{
  const body=signup('locked@example.test','email','customer');
  assert.equal((await send(body)).status,200);
  const code=codes.get(body.identifier),wrong=code==='100000'?'100001':'100000';
  for(let i=0;i<5;i++)assert.equal((await verify(body,wrong)).status,400);
  assert.equal((await verify(body,code)).status,400);
  const expired=signup('expired@example.test','email','customer');
  assert.equal((await send(expired)).status,200);
  await OTPVerification.updateOne({identifier:expired.identifier},{$set:{expiresAt:new Date(Date.now()-1000)}});
  assert.equal((await verify(expired,codes.get(expired.identifier))).status,400);
  const lost=signup('unavailable@example.test','email','customer');
  assert.equal((await send(lost)).status,503);
  assert.ok((await OTPVerification.findOne({identifier:lost.identifier})).consumedAt);
  assert.equal(await User.countDocuments({email:{$in:[body.identifier,expired.identifier,lost.identifier]}}),0);
 });
 await t.test('payment ownership, order idempotency, signature and capture check (provider stub)',async()=>{
  const relogin=await call('/auth/login','POST',{email:customer.email,password});
  assert.equal(relogin.status,200);
  const token=relogin.data.token;
  const body={bookingId:b.data._id};
  assert.equal((await call('/payments/create-order','POST',body,emailSession.data.token)).status,404);
  const order=await call('/payments/create-order','POST',body,token);
  assert.equal(order.status,200);assert.equal(order.data.data.amount,40000);
  assert.equal((await call('/payments/create-order','POST',body,token)).data.data.id,'order_integration');
  assert.equal(orderRequests,1);
  const proof={...body,razorpayOrderId:'order_integration',razorpayPaymentId:'pay_integration'};
  assert.equal((await call('/payments/verify','POST',{...proof,razorpaySignature:'0'.repeat(64)},token)).status,400);
  const signature=crypto.createHmac('sha256',process.env.RAZORPAY_KEY_SECRET).update('order_integration|pay_integration').digest('hex');
  assert.equal((await call('/payments/verify','POST',{...proof,razorpaySignature:signature},token)).status,400);
  assert.equal((await Booking.findById(b.data._id)).paymentStatus,'pending');
  paymentStatus='captured';
  assert.equal((await call('/payments/verify','POST',{...proof,razorpaySignature:signature},token)).status,200);
  assert.equal((await call('/payments/verify','POST',{...proof,razorpaySignature:signature},token)).status,200);
  assert.equal((await Booking.findById(b.data._id)).paymentId,'pay_integration');
 });
 await t.test('20 default categories initialize without replacing existing records',async()=>{
  const old=await Category.findOne({name:'Appliance Repair'});
  await Category.create({name:'Custom category',slug:'custom-service'});
  await initializeCategories();
  await initializeCategories();
  const result=await call('/categories');
  assert.equal(result.status,200);
  assert.equal(DEFAULT_CATEGORIES.length,20);
  assert.equal(new Set(DEFAULT_CATEGORIES.map(c=>c.slug)).size,20);
  for(const c of DEFAULT_CATEGORIES)assert.ok(result.data.some(row=>row.name===c.name));
  assert.equal(result.data.filter(row=>row.name==='Appliance Repair').length,1);
  assert.equal(String(result.data.find(row=>row.name==='Appliance Repair')._id),String(old._id));
  assert.ok(result.data.some(row=>row.slug==='custom-service'));
 });
 await t.test('location-only and category+city matching restrict results to approved available local listings',async()=>{
  const local=await User.create({name:'Local listing',email:'localcity@example.test',role:'worker',password});
  const other=await User.create({name:'Other city listing',email:'othercity@example.test',role:'worker',password});
  const different=await User.create({name:'Other category',email:'othercat@example.test',role:'worker',password});
  const matching=await Worker.create({userId:local._id,title:'Local electrician',categoryName:'Electrical & Wiring',location:'Bhilwara, Rajasthan',isVerified:true,isAvailable:true});
  const foreign=await Worker.create({userId:other._id,title:'Other electrician',categoryName:'Electrical & Wiring',location:'Jaipur',isVerified:true,isAvailable:true});
  const plumber=await Worker.create({userId:different._id,title:'Local plumber',categoryName:'Home Plumbing & Repairs',location:'Bhilwara',isVerified:true,isAvailable:true});
  const city=await call('/matching/workers','POST',{location:'Bhilwara'});
  assert.equal(city.status,200);
  assert.ok(city.data.matches.some(m=>m.worker._id===String(matching._id)));
  assert.ok(city.data.matches.some(m=>m.worker._id===String(plumber._id)));
  assert.ok(city.data.matches.every(m=>m.worker._id!==String(foreign._id)));
  const category=await call('/matching/workers','POST',{location:'bhilwara, Rajasthan',category:'electrical'});
  assert.equal(category.status,200);
  assert.deepEqual(category.data.matches.map(m=>m.worker._id),[String(matching._id)]);
  const invalid=await call('/matching/workers','POST',{location:'.*'});
  assert.equal(invalid.status,200);assert.equal(invalid.data.count,0);
  assert.equal((await call('/matching/workers','POST',{location:42})).status,400);
 });

});
