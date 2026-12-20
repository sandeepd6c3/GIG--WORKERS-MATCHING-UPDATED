import mongoose from 'mongoose';
import User from '../models/User.js';
import Worker from '../models/Worker.js';
import {safeUser} from '../services/sessionService.js';
import {profileFingerprint} from '../utils/profileReview.js';
import ApiError from '../utils/ApiError.js';
export const getProfile=(req,res)=>res.json(safeUser(req.user));
export async function updateProfile(req,res,next){try{
 const {name,avatar,address}=req.body,patch={},wp={};
 if(name!==undefined){if(typeof name!=='string'||name.trim().length<2||name.trim().length>50)throw ApiError.badRequest('Invalid name');patch.name=name.trim();}
 if(address!==undefined){if(typeof address!=='string'||address.length>500)throw ApiError.badRequest('Invalid address');patch.address=address.trim();}
 if(avatar!==undefined){if(typeof avatar!=='string'||avatar.length>500||avatar&&!/^https:\/\//.test(avatar))throw ApiError.badRequest('Invalid avatar URL');patch.avatar=avatar;}
 if(req.body.phone!==undefined&&req.body.phone!==(req.user.phone||''))throw ApiError.badRequest('Contact changes require verification and are not available yet');
 if(req.user.role!=='worker')return res.json(safeUser(await User.findByIdAndUpdate(req.user._id,{$set:patch},{new:true,runValidators:true})));
 for(const [field,max] of Object.entries({title:100,bio:2000,location:150,categoryName:100})){
  if(req.body[field]!==undefined){if(typeof req.body[field]!=='string'||req.body[field].length>max)throw ApiError.badRequest('Invalid '+field);wp[field]=req.body[field].trim();}
 }
 if(req.body.skills!==undefined){if(!Array.isArray(req.body.skills)||req.body.skills.length>20||req.body.skills.some(s=>typeof s!=='string'||s.length>80))throw ApiError.badRequest('Invalid skills');wp.skills=req.body.skills.map(s=>s.trim()).filter(Boolean);}
 if(req.body.experienceYears!==undefined){if(!Number.isInteger(req.body.experienceYears)||req.body.experienceYears<0||req.body.experienceYears>60)throw ApiError.badRequest('Invalid experience');wp.experienceYears=req.body.experienceYears;}
 if(req.body.hourlyRate!==undefined){if(!Number.isFinite(req.body.hourlyRate)||req.body.hourlyRate<=0||req.body.hourlyRate>100000)throw ApiError.badRequest('Invalid hourly rate');wp.hourlyRate=req.body.hourlyRate;}
 let result;
 const session=await mongoose.startSession();
 try{await session.withTransaction(async()=>{
  const before=await User.findById(req.user._id).session(session);
  const worker=await Worker.findOne({userId:req.user._id}).session(session);
  if(!worker||!before?.isActive)throw ApiError.notFound('Worker profile missing');
  const original=profileFingerprint(worker,before);
  const user=await User.findByIdAndUpdate(before._id,{$set:patch},{new:true,runValidators:true,session});
  worker.set(wp);
  // Material edits to an approved or pending listing require a fresh review.
  if(original!==profileFingerprint(worker,user)&&(worker.verificationMethod==='profile'||!worker.isVerified&&worker.verificationStatus==='pending')){
   worker.isVerified=false;worker.isAvailable=false;worker.verificationStatus='not_submitted';
  }
  await worker.save({session});
  result=safeUser(user);
  for(const field of ['title','skills','bio','location','hourlyRate','isAvailable','isVerified','categoryName','experienceYears','verificationStatus','verificationMethod'])result[field]=worker[field];
  result.workerId=worker._id;
 });}finally{await session.endSession();}
 res.json(result);
}catch(e){next(e);}}
