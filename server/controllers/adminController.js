import User from '../models/User.js';
import Worker from '../models/Worker.js';
import Booking from '../models/Booking.js';
import Verification from '../models/Verification.js';
export async function getDashboardStats(req,res,next){try{
  const [totalUsers,totalWorkers,totalBookings,pendingVerifications,paid]=await Promise.all([User.countDocuments(),Worker.countDocuments(),Booking.countDocuments(),Verification.countDocuments({status:'pending',expiresAt:{$gt:new Date()}}),Booking.aggregate([{$match:{paymentStatus:'completed'}},{$group:{_id:null,total:{$sum:'$totalAmount'}}}])]);
  res.json({totalUsers,totalWorkers,totalBookings,pendingVerifications,revenue:paid[0]?.total||0});
}catch(e){next(e);}}
export async function getAllUsers(req,res,next){try{res.json(await User.find().select('name email phone role isActive createdAt').sort({createdAt:-1}).limit(200));}catch(e){next(e);}}
export async function getAllWorkers(req,res,next){try{res.json(await Worker.find().populate('userId','name email avatar').sort({createdAt:-1}).limit(200));}catch(e){next(e);}}
export async function getAllBookings(req,res,next){try{res.json(await Booking.find().populate('customerId','name email').populate('workerId','title categoryName').sort({createdAt:-1}).limit(200));}catch(e){next(e);}}
export async function getPendingVerifications(req,res,next){try{
  const records=await Verification.find({status:'pending',expiresAt:{$gt:new Date()}}).populate({path:'workerId',select:'title categoryName location bio skills hourlyRate experienceYears userId',populate:{path:'userId',select:'name emailVerifiedAt phoneVerifiedAt isActive'}}).limit(100);
  res.json(records.filter(v=>v.workerId?.userId?.isActive).map(v=>({_id:v._id,workerName:v.workerId.userId.name,category:v.workerId.categoryName,status:v.status,reviewType:v.reviewType||'documents',profileFingerprint:v.profileFingerprint,profile:{title:v.workerId.title,location:v.workerId.location,bio:v.workerId.bio,skills:v.workerId.skills,rate:v.workerId.hourlyRate,experience:v.workerId.experienceYears,contactVerified:!!(v.workerId.userId.emailVerifiedAt||v.workerId.userId.phoneVerifiedAt)}})));
}catch(e){next(e);}}
export async function getAllReviews(req,res,next){try{
  const {default:Review}=await import('../models/Review.js');
  res.json(await Review.find().sort({createdAt:-1}).limit(200));
}catch(e){next(e);}}
export async function getAllPayments(req,res,next){try{
  res.json(await Booking.find({paymentStatus:'completed'}).select('paymentId customerName workerName totalAmount paymentStatus').sort({updatedAt:-1}).limit(200));
}catch(e){next(e);}}
