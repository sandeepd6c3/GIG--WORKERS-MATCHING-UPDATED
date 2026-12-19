import {sendOTP,verifyOTP} from '../services/otpService.js';
import {issueSession} from '../services/sessionService.js';
export const handleSendOTP=async(req,res,next)=>{try{res.json(await sendOTP(req.body));}catch(e){next(e);}};
export const handleVerifyOTP=async(req,res,next)=>{try{
  const user=await verifyOTP(req.body);
  res.status(req.body.purpose==='signup'?201:200).json({success:true,...await issueSession(user,res)});
}catch(e){next(e);}};
