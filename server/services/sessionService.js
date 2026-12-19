import crypto from 'node:crypto';
import mongoose from 'mongoose';
import RefreshSession from '../models/RefreshSession.js';
import User from '../models/User.js';
import generateToken from '../utils/generateToken.js';
import ApiError from '../utils/ApiError.js';

const COOKIE = 'gigmatch_refresh';
const SEVEN_DAYS = 7*24*60*60*1000;
const hash = value => crypto.createHash('sha256').update(value).digest('hex');
const secret = () => crypto.randomBytes(32).toString('hex');
const options = () => ({httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict',path:'/api/v1/auth'});
const parse = req => {
  const value = req.cookies?.[COOKIE];
  if (typeof value !== 'string' || !/^[a-f0-9]{24}\.[a-f0-9]{64}$/.test(value)) return null;
  const [id, raw] = value.split('.');
  return {id,tokenHash:hash(raw)};
};
export const safeUser = user => ({
  _id:user._id,name:user.name,email:user.email,phone:user.phone,role:user.role,avatar:user.avatar,address:user.address,isActive:user.isActive
});
export async function issueSession(user,res) {
  if (!user || user.isActive !== true) throw ApiError.unauthorized('Authentication failed');
  const raw=secret(), expiresAt=new Date(Date.now()+SEVEN_DAYS);
  const session=await RefreshSession.create({userId:user._id,tokenHash:hash(raw),expiresAt});
  res.cookie(COOKIE,`${session._id}.${raw}`,{...options(),maxAge:SEVEN_DAYS});
  return {user:safeUser(user),token:generateToken(user._id,session._id)};
}
export async function refreshSession(req,res) {
  const parsed=parse(req);
  if (!parsed) throw ApiError.unauthorized('Session expired');
  const raw=secret(), now=new Date();
  // Atomic compare-and-swap: only one request can consume a given token.
  const session=await RefreshSession.findOneAndUpdate({_id:parsed.id,tokenHash:parsed.tokenHash,revokedAt:null,expiresAt:{$gt:now}},
    {$set:{tokenHash:hash(raw)}},{new:true});
  if (!session) throw ApiError.unauthorized('Session expired');
  const user=await User.findById(session.userId);
  if (!user || user.isActive!==true) {
    await RefreshSession.updateOne({_id:session._id},{$set:{revokedAt:now}});
    throw ApiError.unauthorized('Authentication failed');
  }
  res.cookie(COOKIE,`${session._id}.${raw}`,{...options(),maxAge:Math.max(0,session.expiresAt-now)});
  return {user:safeUser(user),token:generateToken(user._id,session._id)};
}
export async function logoutSession(req,res) {
  const parsed=parse(req);
  if (parsed) await RefreshSession.updateOne({_id:parsed.id,tokenHash:parsed.tokenHash},{$set:{revokedAt:new Date()}});
  res.clearCookie(COOKIE,options());
  return {success:true};
}
