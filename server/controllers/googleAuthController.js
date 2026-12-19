import {authenticateWithGoogle} from '../services/googleAuthService.js';
import {issueSession} from '../services/sessionService.js';
export const handleGoogleAuth=async(req,res,next)=>{try{
  const result=await authenticateWithGoogle(req.body);
  if(result.requiresRoleSelection) return res.json(result);
  res.status(result.created?201:200).json({success:true,...await issueSession(result.user,res)});
}catch(e){next(e);}};
