import { registerUser, loginUser } from '../services/authService.js';
import { issueSession,safeUser,refreshSession,logoutSession } from '../services/sessionService.js';
import Worker from '../models/Worker.js';

export const register = async(req,res,next)=>{try{await registerUser(req.body);}catch(e){next(e);}};
export const login = async(req,res,next)=>{try{res.json(await issueSession(await loginUser(req.body),res));}catch(e){next(e);}};
export const getMe = async(req,res,next)=>{try{
  const user=safeUser(req.user);
  if(user.role==='worker') {
    const worker=await Worker.findOne({userId:user._id}).lean();
    if(worker) Object.assign(user,{workerId:worker._id,title:worker.title,hourlyRate:worker.hourlyRate,skills:worker.skills,location:worker.location,bio:worker.bio,isVerified:worker.isVerified,isAvailable:worker.isAvailable,categoryName:worker.categoryName,experienceYears:worker.experienceYears,verificationStatus:worker.verificationStatus,verificationMethod:worker.verificationMethod});
  }
  res.json(user);
}catch(e){next(e);}};
export const refresh = async(req,res,next)=>{try{res.json(await refreshSession(req,res));}catch(e){next(e);}};
export const logout = async(req,res,next)=>{try{res.json(await logoutSession(req,res));}catch(e){next(e);}};
