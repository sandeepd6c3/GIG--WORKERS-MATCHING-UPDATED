import mongoose from 'mongoose';
import Worker from '../models/Worker.js';
import Verification from '../models/Verification.js';
import ApiError from '../utils/ApiError.js';
import {encryptDocument,decryptDocument} from '../utils/verificationCrypto.js';
export async function submitVerification(req,res,next){try{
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
    await Verification.findOneAndUpdate({workerId:worker._id},{$set:{...docs,status:'pending',expiresAt:new Date(Date.now()+30*86400000)},$unset:{reviewedAt:1,reviewedBy:1}},{upsert:true,session});
    await Worker.updateOne({_id:worker._id},{$set:{verificationStatus:'pending'}},{session});
  });}finally{await session.endSession();}
  res.status(201).json({status:'pending'});
}catch(e){next(e);}}
export async function verificationStatus(req,res,next){try{
  const worker=await Worker.findOne({userId:req.user._id});
  if(!worker)throw ApiError.notFound('Worker profile missing');
  const record=await Verification.findOne({workerId:worker._id,expiresAt:{$gt:new Date()}});
  res.json({status:worker.isVerified?'approved':record?.status||'not_submitted'});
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
    const record=await Verification.findOneAndUpdate({_id:req.params.id,status:'pending',expiresAt:{$gt:new Date()}},{$set:{status:action==='approve'?'approved':'rejected',reviewedBy:req.user._id,reviewedAt:new Date(),expiresAt:new Date(Date.now()+90*86400000)},$unset:{identity:1,certificate:1}},{new:true,session});
    if(!record)throw ApiError.notFound('Pending request not found');
    await Worker.updateOne({_id:record.workerId},{$set:{isVerified:action==='approve',trustTier:action==='approve'?'Gold Tier':'Bronze Tier',verificationStatus:record.status}},{session});
  });}finally{await session.endSession();}
  res.json({success:true});
}catch(e){next(e);}}
