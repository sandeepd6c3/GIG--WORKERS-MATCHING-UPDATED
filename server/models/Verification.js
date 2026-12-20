import mongoose from 'mongoose';
const encrypted=new mongoose.Schema({ciphertext:Buffer,iv:Buffer,tag:Buffer,mimeType:String},{_id:false});
const schema=new mongoose.Schema({
  workerId:{type:mongoose.Schema.Types.ObjectId,ref:'Worker',required:true,unique:true},
  status:{type:String,enum:['pending','approved','rejected'],default:'pending'},
  reviewType:{type:String,enum:['profile','documents'],default:'documents'},
  profileFingerprint:String,
  identity:{type:encrypted,select:false},
  certificate:{type:encrypted,select:false},
  reviewedBy:{type:mongoose.Schema.Types.ObjectId,ref:'User'},
  reviewedAt:Date,
  // Documents are erased after moderation. TTL removes abandoned requests.
  expiresAt:{type:Date,required:true,index:{expires:0}}
},{timestamps:true});
export default mongoose.model('Verification',schema);
