import mongoose from 'mongoose';
import Worker from '../models/Worker.js';
import User from '../models/User.js';
import Category from '../models/Category.js';
import Notification from '../models/Notification.js';
import {profileFingerprint,validateReviewProfile} from '../utils/profileReview.js';
import Verification from '../models/Verification.js';
import ApiError from '../utils/ApiError.js';
import {encryptDocument,decryptDocument} from '../utils/verificationCrypto.js';
export async function submitVerification(req,res,next){try{
  if(process.env.ENABLE_DOCUMENT_VERIFICATION!=='true')throw new ApiError(503,'Document submission is not available');
  const identity=req.files?.identity?.[0],certificate=req.files?.certificate?.[0];
  if(!identity||!certificate)throw ApiError.badRequest('Both documents are required');
  const worker=await Worker.findOne({userId:req.user._id});
  if(!worker)throw ApiError.notFound('Worker profile missing');
  if(worker.isVerified)throw new ApiError(409,'Worker already verified');
  const docs={identity:encryptDocument(identity.buffer,identity.mimetype),certificate:encryptDocument(certificate.buffer,certificate.mimetype)};
  const session=await mongoose.startSession();
  try{await session.withTransaction(async()=>{
    const existing=await Verification.findOne({workerId:worker._id}).session(session);
    if(existing?.status==='pending'&&existing.expiresAt>new Date())throw new ApiError(409,'Verification already pending');
    await Verification.findOneAndUpdate({workerId:worker._id},{$set:{...docs,reviewType:'documents',status:'pending',expiresAt:new Date(Date.now()+30*86400000)},$unset:{reviewedAt:1,reviewedBy:1,profileFingerprint:1}},{upsert:true,session});
    await Worker.updateOne({_id:worker._id},{$set:{verificationStatus:'pending'}},{session});
  });}finally{await session.endSession();}
  res.status(201).json({status:'pending'});
}catch(e){next(e);}}
// Manual listing approval: no identity documents or claims of background checks.
export async function requestProfileReview(req,res,next){try{
 const session=await mongoose.startSession();
 try{await session.withTransaction(async()=>{
  const worker=await Worker.findOne({userId:req.user._id}).session(session);
  const user=await User.findById(req.user._id).session(session);
  if(!worker||!user?.isActive)throw ApiError.notFound('Worker profile missing');
  if(worker.isVerified)throw new ApiError(409,'Profile is already approved');
  validateReviewProfile(worker,user);
  if(!await Category.exists({name:worker.categoryName}).session(session))throw ApiError.badRequest('Choose an existing service category');
  const fingerprint=profileFingerprint(worker,user);
  const existing=await Verification.findOne({workerId:worker._id}).session(session);
  if(existing?.status==='pending'&&existing.expiresAt>new Date()&&(existing.reviewType!=='profile'||existing.profileFingerprint===fingerprint))throw new ApiError(409,'Review already pending');
  await Verification.findOneAndUpdate({workerId:worker._id},{$set:{reviewType:'profile',profileFingerprint:fingerprint,status:'pending',expiresAt:new Date(Date.now()+30*86400000)},$unset:{identity:1,certificate:1,reviewedAt:1,reviewedBy:1}},{upsert:true,session,runValidators:true});
  await Worker.updateOne({_id:worker._id},{$set:{verificationStatus:'pending',isAvailable:false}},{session});
 });}finally{await session.endSession();}
 res.status(201).json({status:'pending'});
}catch(e){next(e);}}
export async function verificationStatus(req,res,next){try{
  const worker=await Worker.findOne({userId:req.user._id});
  if(!worker)throw ApiError.notFound('Worker profile missing');
  const record=await Verification.findOne({workerId:worker._id,expiresAt:{$gt:new Date()}});
  const stale=record?.reviewType==='profile'&&record.status==='pending'&&record.profileFingerprint!==profileFingerprint(worker,req.user);
  res.json({status:worker.isVerified?'approved':stale?'not_submitted':record?.status==='approved'?'not_submitted':record?.status||'not_submitted',reviewType:record?.reviewType||worker.verificationMethod});
}catch(e){next(e);}}
export async function getVerificationDocument(req,res,next){try{
  const field=req.params.kind;
  if(!['identity','certificate'].includes(field))throw ApiError.notFound('Document not found');
  const record=await Verification.findOne({_id:req.params.id,status:'pending',expiresAt:{$gt:new Date()}}).select('+'+field);
  if(!record?.[field])throw ApiError.notFound('Document not found');
  const doc=record[field];
  res.set({'Content-Type':'application/octet-stream','Content-Disposition':'attachment; filename="'+field+(doc.mimeType==='application/pdf'?'.pdf':doc.mimeType==='image/png'?'.png':'.jpg')+'"','Cache-Control':'no-store'});
  res.send(decryptDocument(doc));
}catch(e){next(e);}}
export async function moderateVerification(req,res,next){try{
  const {action}=req.body;
  if(!['approve','reject'].includes(action))throw ApiError.badRequest('Invalid action');
  const session=await mongoose.startSession();
  try{await session.withTransaction(async()=>{
    const record=await Verification.findOne({_id:req.params.id,status:'pending',expiresAt:{$gt:new Date()}}).session(session);
    if(!record)throw ApiError.notFound('Pending request not found');
    const worker=await Worker.findById(record.workerId).session(session);
    const user=worker?await User.findById(worker.userId).session(session):null;
    if(!worker||!user?.isActive)throw ApiError.notFound('Active worker not found');
    if(action==='approve'&&record.reviewType==='profile'){
      if(req.body.profileFingerprint!==record.profileFingerprint||profileFingerprint(worker,user)!==record.profileFingerprint)throw new ApiError(409,'Worker profile changed. Ask the worker to resubmit and review the new details.');
      validateReviewProfile(worker,user);
      if(!await Category.exists({name:worker.categoryName}).session(session))throw ApiError.badRequest('Service category no longer exists');
    }
    const status=action==='approve'?'approved':'rejected';
    await Verification.updateOne({_id:record._id},{$set:{status,reviewedBy:req.user._id,reviewedAt:new Date(),expiresAt:new Date(Date.now()+90*86400000)},$unset:{identity:1,certificate:1}},{session});
    await Worker.updateOne({_id:worker._id},{$set:{isVerified:action==='approve',isAvailable:false,verificationMethod:record.reviewType||'documents',trustTier:'Bronze Tier',verificationStatus:status}},{session});
    await Notification.create([{userId:user._id,title:action==='approve'?'Service profile approved':'Service profile review declined',message:action==='approve'?'Your listing is now public. Turn on availability to receive bookings.':'Review your service details before requesting another review.'}],{session});
  });}finally{await session.endSession();}
  res.json({success:true});
}catch(e){next(e);}}
