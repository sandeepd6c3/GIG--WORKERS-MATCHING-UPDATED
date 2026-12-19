import mongoose from 'mongoose';
import Booking from '../models/Booking.js';
import BookingSlot from '../models/BookingSlot.js';
import Worker from '../models/Worker.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';
import ApiError from '../utils/ApiError.js';
import {canTransition,priceFor} from '../utils/bookingRules.js';

export async function createBooking(req,res,next){try{
  const {workerId,date,time,hours=2,address,notes=''}=req.body;
  if(!mongoose.isValidObjectId(workerId)||typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date)||typeof time!=='string'||!/^([01]\d|2[0-3]):(00|30)$/.test(time)||typeof address!=='string'||address.trim().length<5||address.length>500||typeof notes!=='string'||notes.length>2000||!Number.isInteger(hours)||hours<1||hours>8)throw ApiError.badRequest('Invalid booking details');
  const calendar=new Date(date+'T00:00:00Z');
  if(!Number.isFinite(+calendar)||calendar.toISOString().slice(0,10)!==date)throw ApiError.badRequest('Invalid date');
  const start=new Date(date+'T'+time+':00+05:30');
  if(!Number.isFinite(+start)||start<=new Date())throw ApiError.badRequest('Choose a future local date and time');
  const worker=await Worker.findOne({_id:workerId,isVerified:true,isAvailable:true});
  if(!worker)throw ApiError.notFound('Available verified worker not found');
  const provider=await User.findOne({_id:worker.userId,isActive:true,role:'worker'});
  if(!provider||String(provider._id)===String(req.user._id))throw ApiError.badRequest('Worker not eligible');
  const totalAmount=priceFor(hours,worker.hourlyRate);
  const session=await mongoose.startSession();
  let booking;
  try{
    await session.withTransaction(async()=>{
      [booking]=await Booking.create([{customerId:req.user._id,customerName:req.user.name,workerId:worker._id,workerName:provider.name,workerAvatar:provider.avatar,category:worker.categoryName,date:new Date(date+'T00:00:00Z'),time,hours,address:address.trim(),notes,totalAmount}],{session});
      await Notification.create([{userId:provider._id,title:'New booking request',message:'A customer requested your service.'}],{session});
    });
  }finally{await session.endSession();}
  res.status(201).json(booking);
}catch(e){next(e);}}
export async function getMyBookings(req,res,next){try{
  const query={customerId:req.user._id};
  if(req.user.role==='worker'){
    const worker=await Worker.findOne({userId:req.user._id});
    if(!worker)throw ApiError.notFound('Worker profile missing');
    delete query.customerId;query.workerId=worker._id;
  }
  res.json(await Booking.find(query).populate('customerId','name avatar').populate('workerId','title categoryName').sort({createdAt:-1}).limit(100));
}catch(e){next(e);}}
export async function updateBookingStatus(req,res,next){try{
  const {status}=req.body;
  const initial=await Booking.findById(req.params.id);
  if(!initial)throw ApiError.notFound('Booking not found');
  const worker=await Worker.findById(initial.workerId);
  const role=req.user.role;
  const allowed=role==='admin'||role==='customer'&&String(initial.customerId)===String(req.user._id)||role==='worker'&&String(worker?.userId)===String(req.user._id);
  if(!allowed)throw ApiError.forbidden('Access denied');
  if(!canTransition(role,initial.status,status))throw ApiError.badRequest('Invalid booking status transition');
  const session=await mongoose.startSession();let booking;
  try{
    await session.withTransaction(async()=>{
      booking=await Booking.findOneAndUpdate({_id:initial._id,status:initial.status},{$set:{status}},{new:true,session});
      if(!booking)throw new ApiError(409,'Booking status changed; reload and retry');
      if(status==='accepted'){
        if(!worker?.isAvailable||!worker?.isVerified)throw ApiError.badRequest('Worker not eligible to accept');
        const date=initial.date.toISOString().slice(0,10);
        const start=new Date(date+'T'+initial.time+':00+05:30');
        if(!Number.isFinite(+start)||start<=new Date())throw ApiError.badRequest('Booking time has passed');
        const slots=Array.from({length:initial.hours*2},(_,i)=>({workerId:initial.workerId,bookingId:initial._id,start:new Date(+start+i*1800000)}));
        await BookingSlot.insertMany(slots,{session});
      }
      if(status==='cancelled')await BookingSlot.deleteMany({bookingId:initial._id},{session});
      if(status==='completed')await Worker.updateOne({_id:initial.workerId},{$inc:{completedJobs:1}},{session});
      const target=role==='worker'?initial.customerId:worker?.userId;
      if(target)await Notification.create([{userId:target,title:'Booking updated',message:'Your booking status is now '+status.replaceAll('_',' ')}],{session});
    });
  }finally{await session.endSession();}
  res.json(booking);
}catch(e){next(e);}}
