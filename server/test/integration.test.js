import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import {MongoMemoryReplSet} from 'mongodb-memory-server';
import {createApp} from '../server.js';
import User from '../models/User.js';
import Worker from '../models/Worker.js';
import Booking from '../models/Booking.js';
import RefreshSession from '../models/RefreshSession.js';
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
 const next=await call('/auth/refresh','POST',null,null,cookie);
 assert.equal(next.status,200);assert.notEqual(next.cookie.split(';')[0],cookie);
 assert.equal((await call('/auth/refresh','POST',null,null,cookie)).status,401);
 const future=new Date(Date.now()+86400000).toISOString().slice(0,10);
 const b=await call('/bookings','POST',{workerId:String(profile._id),date:future,time:'10:00',hours:2,address:'Test address Jaipur',totalAmount:1,customerId:String(worker._id),status:'completed',paymentStatus:'completed'},ctoken);
 assert.equal(b.status,201);assert.equal(b.data.totalAmount,400);assert.equal(b.data.status,'pending');assert.equal(b.data.paymentStatus,'pending');assert.equal(b.data.customerId,String(customer._id));
 assert.equal((await call('/bookings/'+b.data._id+'/status','PATCH',{status:'accepted'},ctoken)).status,400);
 for(const status of ['accepted','in_progress','completed'])assert.equal((await call('/bookings/'+b.data._id+'/status','PATCH',{status},wtoken)).status,200);
 assert.equal((await Booking.findById(b.data._id)).status,'completed');
 const review={workerId:String(profile._id),bookingId:b.data._id,rating:5,comment:'Test'};
 assert.equal((await call('/reviews','POST',review,ctoken)).status,201);
 assert.equal((await call('/reviews','POST',review,ctoken)).status,409);
 assert.equal((await call('/auth/logout','POST',null,null,next.cookie.split(';')[0])).status,200);
 assert.equal((await call('/auth/me','GET',null,ctoken)).status,401);
 const sessions=await RefreshSession.find({userId:customer._id}).select('+tokenHash');
 assert.equal(sessions.length,1);assert.match(sessions[0].tokenHash,/^[a-f0-9]{64}$/);
});
