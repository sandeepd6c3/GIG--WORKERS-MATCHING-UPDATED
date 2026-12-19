import mongoose from 'mongoose';
import Review from '../models/Review.js';
import Worker from '../models/Worker.js';
import Booking from '../models/Booking.js';
import ApiError from '../utils/ApiError.js';
export async function createReview(req,res,next){try{
  const {bookingId,workerId,rating,comment=''}=req.body;
  if(!mongoose.isValidObjectId(bookingId)||!mongoose.isValidObjectId(workerId)||!Number.isInteger(rating)||rating<1||rating>5||typeof comment!=='string'||comment.length>2000)throw ApiError.badRequest('Invalid review');
  const booking=await Booking.findOne({_id:bookingId,workerId,customerId:req.user._id,status:'completed'});
  if(!booking)throw ApiError.forbidden('Only the customer of a completed booking can review');
  const session=await mongoose.startSession();let review;
  try{
    await session.withTransaction(async()=>{
      [review]=await Review.create([{bookingId,workerId,rating,comment:comment.trim(),customerId:req.user._id,customerName:req.user.name}],{session});
      const [stats]=await Review.aggregate([{$match:{workerId:booking.workerId}},{$group:{_id:null,rating:{$avg:'$rating'},count:{$sum:1}}}]).session(session);
      await Worker.updateOne({_id:workerId},{$set:{averageRating:stats.rating,reviewsCount:stats.count}},{session});
    });
  }finally{await session.endSession();}
  res.status(201).json(review);
}catch(e){next(e);}}
export async function getWorkerReviews(req,res,next){try{res.json(await Review.find({workerId:req.params.workerId}).select('customerName rating comment createdAt').sort({createdAt:-1}).limit(100));}catch(e){next(e);}}
