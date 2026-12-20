import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import {createApp} from '../server.js';
import {canTransition,priceFor} from '../utils/bookingRules.js';
import {verifySignature,capturedPaymentMatches} from '../utils/paymentRules.js';
import {encryptDocument,decryptDocument} from '../utils/verificationCrypto.js';
import {calculateMatchScore} from '../services/matchingService.js';
import {publicWorker} from '../utils/publicWorker.js';
import {normalizeIdentifier,generateSecureOTP} from '../utils/otpUtils.js';
import {verifyGoogleCredential} from '../services/googleAuthService.js';
import {sendOTPEmail} from '../services/emailService.js';
import generateToken from '../utils/generateToken.js';
import Verification from '../models/Verification.js';
process.env.JWT_SECRET=crypto.randomBytes(32).toString('hex');
process.env.VERIFICATION_ENCRYPTION_KEY=crypto.randomBytes(32).toString('hex');

test('customer cannot confirm or complete a booking',()=>{assert.equal(canTransition('customer','pending','accepted'),false);assert.equal(canTransition('customer','in_progress','completed'),false);assert.equal(canTransition('customer','pending','cancelled'),true);});
test('worker lifecycle and terminal state',()=>{assert.equal(canTransition('worker','pending','accepted'),true);assert.equal(canTransition('worker','accepted','in_progress'),true);assert.equal(canTransition('worker','in_progress','completed'),true);assert.equal(canTransition('worker','completed','pending'),false);});
test('server price and invalid hours',()=>{assert.equal(priceFor(2,199.99),399.98);assert.throws(()=>priceFor(-2,200));assert.throws(()=>priceFor(2,-3));});
test('payment signature authenticates exact message only',()=>{const secret='test-key', msg='order_1|pay_1'; const sig=crypto.createHmac('sha256',secret).update(msg).digest('hex');assert(verifySignature(secret,msg,sig));assert(!verifySignature(secret,msg+'x',sig));assert(!verifySignature(secret,msg,'valid_mock_signature'));});
test('payment captured amount, order and currency are required',()=>{const b={razorpayOrderId:'order_x',totalAmount:500};const p={id:'pay_y',status:'captured',order_id:'order_x',amount:50000,currency:'INR'};assert(capturedPaymentMatches(p,b));for(const patch of [{amount:1},{status:'authorized'},{order_id:'other'},{currency:'USD'}])assert(!capturedPaymentMatches({...p,...patch},b));});
test('document encryption round trip and tamper rejection',()=>{const pdf=Buffer.from('%PDF-1.7 example');const encrypted=encryptDocument(pdf,'application/pdf');assert(!encrypted.ciphertext.equals(pdf));assert.deepEqual(decryptDocument(encrypted),pdf);const broken={...encrypted,tag:Buffer.alloc(16)};assert.throws(()=>decryptDocument(broken));assert.throws(()=>encryptDocument(Buffer.from('not pdf'),'application/pdf'));});
test('encrypted verification model does not select documents by default',()=>{assert.equal(Verification.schema.path('identity').options.select,false);assert.equal(Verification.schema.path('certificate').options.select,false);});
test('matching actual ratings and deterministic score',()=>{const w={title:'Electrician',categoryName:'Electrical',skills:['wiring'],location:'Jaipur',isAvailable:true,averageRating:0,experienceYears:0,hourlyRate:150};const req={service:'electrician',location:'Jaipur',budget:200};const a=calculateMatchScore(w,req),b=calculateMatchScore({...w,averageRating:5},req);assert.equal(a.breakdown.rating,0);assert.equal(a.breakdown.experience,0);assert(b.matchScore>a.matchScore);assert.deepEqual(a,calculateMatchScore(w,req));assert(a.matchScore>=0&&a.matchScore<=100);});
test('public profile strips private user contact fields',()=>{const w=publicWorker({_id:'w',userId:{_id:'u',name:'Worker',email:'private@example.test',phone:'1234'},averageRating:0});assert(!('email' in w.userId));assert(!('phone' in w.userId));assert.equal(w.rating,0);});
test('OTP normalized and numeric',()=>{assert.equal(normalizeIdentifier('+91 98765 43210','sms'),'9876543210');assert.equal(normalizeIdentifier(' A@EXAMPLE.COM ','email'),'a@example.com');assert.throws(()=>normalizeIdentifier('abc','sms'));assert.match(generateSecureOTP(),/^\d{6}$/);});
test('verified Google ID requires configured audience and actual token',async()=>{delete process.env.GOOGLE_CLIENT_ID;await assert.rejects(()=>verifyGoogleCredential('test_google_token_anything'),{statusCode:503});});
test('access JWT includes issuer, audience, session and short expiration',()=>{const token=generateToken('u','s'),claims=jwt.verify(token,process.env.JWT_SECRET,{issuer:'gigmatch',audience:'gigmatch-api',algorithms:['HS256']});assert.equal(claims.sid,'s');assert.equal(claims.sub,'u');assert.equal(claims.exp-claims.iat,900);});
test('real HTTP endpoints fail closed while DB is unavailable',async(t)=>{
 const server=createApp().listen(0,'127.0.0.1');
 await new Promise((r,j)=>{server.once('listening',r);server.once('error',j);});
 t.after(()=>new Promise(r=>server.close(r)));
 const url='http://127.0.0.1:'+server.address().port+'/api/v1';
 for(const [path,method] of [['/health','GET'],['/workers','GET'],['/categories','GET'],['/auth/login','POST'],['/auth/otp/send','POST'],['/bookings','POST'],['/payments/verify','POST'],['/admin/stats','GET']]){
   const res=await fetch(url+path,{method,headers:{'Content-Type':'application/json'},...(method==='POST'?{body:'{}'}:{})});
   assert.equal(res.status,503,path);
   const data=await res.json();assert(!data.token);assert(!data.data);
 }
});

test('Brevo HTTPS delivery validates configuration and acknowledgement, keeps secrets out of errors', async t => {
  const previous = Object.fromEntries(['EMAIL_PROVIDER','BREVO_API_KEY','BREVO_SENDER_EMAIL'].map(k=>[k,process.env[k]]));
  t.after(()=>{for(const [key,value] of Object.entries(previous)){if(value===undefined)delete process.env[key];else process.env[key]=value;}});
  process.env.EMAIL_PROVIDER='brevo';
  delete process.env.BREVO_API_KEY;
  delete process.env.BREVO_SENDER_EMAIL;
  const input={to:'recipient@example.test',otp:'123456',purpose:'login'};
  await assert.rejects(()=>sendOTPEmail(input),/NOT_CONFIGURED/);
  process.env.BREVO_API_KEY='test-provider-key';
  process.env.BREVO_SENDER_EMAIL='sender@example.test';
  let status=201, body={messageId:'test-message'};
  t.mock.method(globalThis,'fetch',async (url,opts)=>{
    assert.equal(url,'https://api.brevo.com/v3/smtp/email');
    assert.equal(opts.method,'POST');
    assert.equal(opts.headers['api-key'],'test-provider-key');
    assert.ok(opts.signal);
    const message=JSON.parse(opts.body);
    assert.deepEqual(message.sender,{name:'GigMatch AI',email:'sender@example.test'});
    assert.deepEqual(message.to,[{email:input.to}]);
    assert.match(message.textContent,/123456/);
    assert.match(message.htmlContent,/123456/);
    return Response.json(body,{status});
  });
  assert.deepEqual(await sendOTPEmail(input),{success:true,provider:'brevo'});
  body={};await assert.rejects(()=>sendOTPEmail(input),/did not confirm/);
  status=401;body={error:'test-provider-key 123456'};
  await assert.rejects(()=>sendOTPEmail(input),{message:'Brevo email delivery failed: 401'});
});
