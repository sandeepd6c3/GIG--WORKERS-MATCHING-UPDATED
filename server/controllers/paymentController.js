import Booking from '../models/Booking.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import {verifySignature,capturedPaymentMatches} from '../utils/paymentRules.js';

function configured(){
  if(!process.env.RAZORPAY_KEY_ID||!process.env.RAZORPAY_KEY_SECRET)throw new ApiError(503,'Payments are not configured');
}
async function razorpay(path,method='GET',body){
  configured();
  const response=await fetch('https://api.razorpay.com/v1'+path,{method,headers:{Authorization:'Basic '+Buffer.from(process.env.RAZORPAY_KEY_ID+':'+process.env.RAZORPAY_KEY_SECRET).toString('base64'),'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(12000)});
  if(!response.ok)throw new ApiError(502,'Payment provider unavailable');
  return response.json();
}
async function ownedBooking(req){
  const booking=await Booking.findOne({_id:req.body.bookingId,customerId:req.user._id});
  if(!booking)throw ApiError.notFound('Booking not found');
  if(booking.status!=='completed')throw ApiError.badRequest('Only completed bookings can be paid');
  return booking;
}
export async function createOrder(req,res,next){try{
  configured();
  const booking=await ownedBooking(req);
  if(booking.paymentStatus==='completed')throw new ApiError(409,'Already paid');
  const amount=Math.round(booking.totalAmount*100);
  if(!Number.isSafeInteger(amount)||amount<100)throw ApiError.badRequest('Invalid payment amount');
  let orderId=booking.razorpayOrderId;
  if(!orderId){
    // Reserve creation in Mongo before contacting the payment provider. Ambiguous failures require manual reconciliation.
    const lock=await Booking.updateOne({_id:booking._id,razorpayOrderId:null,paymentOrderPending:{$ne:true}},{$set:{paymentOrderPending:true}});
    if(!lock.modifiedCount)throw new ApiError(409,'Payment order is being processed; contact support if it remains pending');
    const order=await razorpay('/orders','POST',{amount,currency:'INR',receipt:String(booking._id)});
    if(typeof order.id!=='string'||order.amount!==amount||order.currency!=='INR')throw new ApiError(502,'Payment provider returned invalid order');
    orderId=order.id;
    await Booking.updateOne({_id:booking._id,paymentOrderPending:true},{$set:{razorpayOrderId:orderId,paymentOrderPending:false}});
  }
  res.json(new ApiResponse(200,'Order created',{id:orderId,amount,currency:'INR',keyId:process.env.RAZORPAY_KEY_ID}));
}catch(e){next(e);}}
async function recordCaptured(booking,payment){
  if(!capturedPaymentMatches(payment,booking))throw ApiError.badRequest('Payment has not been verified as captured');
  if(booking.paymentStatus==='completed'){
    if(booking.paymentId===payment.id)return booking;
    throw new ApiError(409,'Booking already paid');
  }
  const updated=await Booking.findOneAndUpdate({_id:booking._id,paymentStatus:{$ne:'completed'},razorpayOrderId:payment.order_id},{$set:{paymentStatus:'completed',paymentId:payment.id}},{new:true});
  if(updated)return updated;
  const current=await Booking.findById(booking._id);
  if(current?.paymentId===payment.id)return current;
  throw new ApiError(409,'Payment state changed');
}
export async function verifyPayment(req,res,next){try{
  configured();const booking=await ownedBooking(req);
  const {razorpayPaymentId,razorpayOrderId,razorpaySignature}=req.body;
  if(typeof razorpayPaymentId!=='string'||!/^pay_[A-Za-z0-9]+$/.test(razorpayPaymentId)||!booking.razorpayOrderId||razorpayOrderId!==booking.razorpayOrderId||!verifySignature(process.env.RAZORPAY_KEY_SECRET,booking.razorpayOrderId+'|'+razorpayPaymentId,razorpaySignature))throw ApiError.badRequest('Invalid payment signature');
  const payment=await razorpay('/payments/'+razorpayPaymentId);
  const updated=await recordCaptured(booking,payment);
  res.json(new ApiResponse(200,'Payment verified',updated));
}catch(e){next(e);}}
export async function webhook(req,res,next){try{
  if(!process.env.RAZORPAY_WEBHOOK_SECRET)throw new ApiError(503,'Webhook not configured');
  if(!req.rawBody||!verifySignature(process.env.RAZORPAY_WEBHOOK_SECRET,req.rawBody,req.get('x-razorpay-signature')))throw ApiError.badRequest('Invalid webhook signature');
  if(req.body.event==='payment.captured'){
    const payment=req.body.payload?.payment?.entity;
    if(!payment?.order_id)throw ApiError.badRequest('Invalid webhook');
    const booking=await Booking.findOne({razorpayOrderId:payment.order_id,status:'completed'});
    if(booking)await recordCaptured(booking,payment);
  }
  res.json({received:true});
}catch(e){next(e);}}
