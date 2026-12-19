import crypto from 'node:crypto';
import User from '../models/User.js';
import OTPVerification from '../models/OTPVerification.js';
import ApiError from '../utils/ApiError.js';
import {normalizeIdentifier,generateSecureOTP} from '../utils/otpUtils.js';
import {sendOTPEmail} from './emailService.js';
import {sendOTPSMS} from './smsService.js';
import {createVerifiedUser} from './authService.js';

const result = {success:true,message:'If eligible, a verification code will be sent.',expiresInSeconds:300,resendCooldownSeconds:60};
const keyFor=(identifier,channel,purpose)=>({identifier,channel,purpose});
const identity=(id,channel)=>channel==='email'?{email:id}:{phone:id};
const verificationField=channel=>channel==='email'?'emailVerifiedAt':'phoneVerifiedAt';
const digest=(otp,challenge)=>crypto.createHmac('sha256',process.env.OTP_SECRET || process.env.JWT_SECRET).update(challenge+':'+otp).digest('hex');
function validatePurpose(purpose) {if(!['signup','login'].includes(purpose)) throw ApiError.badRequest('Invalid verification purpose');}

export async function sendOTP({identifier,channel,purpose,name,role}) {
  validatePurpose(purpose);
  const id=normalizeIdentifier(identifier,channel);
  if(purpose==='signup'&&(!['customer','worker'].includes(role)||typeof name!=='string'||name.trim().length<2||name.trim().length>50)) throw ApiError.badRequest('Valid name and role required');
  const user=await User.findOne(identity(id,channel));
  if((purpose==='signup'&&user)||(purpose==='login'&&(!user||!user[verificationField(channel)]||user.isActive!==true||user.role==='admin'))) return result;
  const now=new Date(), challenge=crypto.randomBytes(16).toString('hex'), otp=generateSecureOTP();
  const filter=keyFor(id,channel,purpose);
  const otpHash=digest(otp,challenge);
  // Unique compound index + conditional upsert closes parallel resend bypasses.
  let record;
  try {
    record=await OTPVerification.findOneAndUpdate({...filter,resendCooldownUntil:{$lte:now}},
      {$set:{...filter,challenge,otpHash,metadata:purpose==='signup'?{name:name.trim(),role}:{},expiresAt:new Date(+now+300000),resendCooldownUntil:new Date(+now+60000),attempts:0,maxAttempts:5,consumedAt:null}},
      {upsert:true,new:true,runValidators:true,setDefaultsOnInsert:false});
  }catch(e){if(e.code===11000) throw new ApiError(429,'Please wait before requesting another code'); throw e;}
  try {
    if(channel==='email') await sendOTPEmail({to:id,otp,purpose});
    else await sendOTPSMS({phone:id,otp,purpose});
  } catch {
    // Invalidate only this generation; do not report provider internals or OTP.
    await OTPVerification.updateOne({_id:record._id,challenge},{$set:{consumedAt:new Date()}});
    throw new ApiError(503,'Verification delivery is temporarily unavailable');
  }
  return result;
}
export async function verifyOTP({identifier,channel,purpose,otp}) {
  validatePurpose(purpose);
  const id=normalizeIdentifier(identifier,channel);
  if(typeof otp!=='string'||!/^\d{6}$/.test(otp)) throw ApiError.badRequest('Invalid verification code');
  const now=new Date();
  // Atomically reserve an attempt, including concurrent requests.
  const record=await OTPVerification.findOneAndUpdate({...keyFor(id,channel,purpose),consumedAt:null,expiresAt:{$gt:now},attempts:{$lt:5}},{$inc:{attempts:1}},{new:true});
  const invalid=()=>ApiError.badRequest('Invalid or expired verification code; request a new code if needed');
  if(!record||!record.challenge||!record.otpHash||!/^\w{64}$/.test(record.otpHash)) throw invalid();
  const actual=Buffer.from(digest(otp,record.challenge),'hex'), expected=Buffer.from(record.otpHash,'hex');
  if(actual.length!==expected.length||!crypto.timingSafeEqual(actual,expected)) throw invalid();
  const consumed=await OTPVerification.updateOne({_id:record._id,challenge:record.challenge,consumedAt:null,expiresAt:{$gt:new Date()}},{$set:{consumedAt:new Date()}});
  if(consumed.modifiedCount!==1) throw invalid();
  if(purpose==='signup'){
    const {name,role}=record.metadata;
    if(!['customer','worker'].includes(role)) throw invalid();
    return createVerifiedUser({name,role,...identity(id,channel),[verificationField(channel)]:new Date(),isActive:true});
  }
  const user=await User.findOne({...identity(id,channel),[verificationField(channel)]:{$exists:true,$ne:null},isActive:true,role:{$ne:'admin'}});
  if(!user) throw invalid();
  return user;
}
