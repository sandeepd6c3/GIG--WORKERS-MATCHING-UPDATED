import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import User from '../models/User.js';
import RefreshSession from '../models/RefreshSession.js';
export const protect=async(req,res,next)=>{
  let decoded;
  try{
    const token=req.headers.authorization?.match(/^Bearer (\S+)$/)?.[1];
    decoded=jwt.verify(token,process.env.JWT_SECRET,{algorithms:['HS256'],issuer:'gigmatch',audience:'gigmatch-api'});
    if(decoded.typ!=='access'||!mongoose.isValidObjectId(decoded.sub)||!mongoose.isValidObjectId(decoded.sid)) throw Error();
  }catch{return res.status(401).json({message:'Authentication required'});}
  try{
    const [user,session]=await Promise.all([User.findById(decoded.sub),RefreshSession.exists({_id:decoded.sid,userId:decoded.sub,revokedAt:null,expiresAt:{$gt:new Date()}})]);
    if(!session||!user||user.isActive!==true) return res.status(401).json({message:'Authentication required'});
    req.user=user; next();
  }catch(e){next(e);}
};
export const authorize=(...roles)=>(req,res,next)=>roles.includes(req.user?.role)?next():res.status(403).json({message:'Access denied'});
