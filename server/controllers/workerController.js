import Worker from '../models/Worker.js';
import Category from '../models/Category.js';
import {publicWorker} from '../utils/publicWorker.js';
import ApiError from '../utils/ApiError.js';
const escapeRegex=s=>s.replace(/[.*+?^$${}()|[\]\\]/g,'\\$&');
const eligibility={isVerified:true};
const activeUser={path:'userId',select:'name avatar',match:{isActive:true}};
export async function getWorkers(req,res,next){try{
  const {category,search}=req.query;
  if([category,search].some(v=>v!==undefined&&(typeof v!=='string'||v.length>100)))throw ApiError.badRequest('Invalid search');
  const filter={...eligibility};
  if(category){
    const record=await Category.findOne({slug:category});
    filter.categoryName={$regex:escapeRegex(record?.name||category),$options:'i'};
  }
  if(search)filter.$or=['title','categoryName','skills'].map(field=>({[field]:{$regex:escapeRegex(search),$options:'i'}}));
  const workers=await Worker.find(filter).populate(activeUser).sort({averageRating:-1,_id:1}).limit(100);
  const data=workers.filter(w=>w.userId).map(publicWorker);
  res.json({success:true,count:data.length,data});
}catch(e){next(e);}}
export async function getWorkerById(req,res,next){try{
  const worker=await Worker.findOne({_id:req.params.id,...eligibility}).populate(activeUser);
  if(!worker?.userId)throw ApiError.notFound('Worker not found');
  res.json(publicWorker(worker));
}catch(e){next(e);}}
export async function updateAvailability(req,res,next){try{
  if(typeof req.body.isAvailable!=='boolean')throw ApiError.badRequest('Availability must be boolean');
  const worker=await Worker.findOneAndUpdate({userId:req.user._id,...(req.body.isAvailable?{isVerified:true}:{})},{$set:{isAvailable:req.body.isAvailable}},{new:true});
  if(!worker)throw ApiError.badRequest('Approve your worker profile before accepting bookings');
  res.json({success:true,isAvailable:worker.isAvailable});
}catch(e){next(e);}}
