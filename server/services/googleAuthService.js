import { OAuth2Client } from 'google-auth-library';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import {createVerifiedUser} from './authService.js';

export async function verifyGoogleCredential(credential) {
  if(typeof credential!=='string'||credential.length>10000) throw ApiError.badRequest('Invalid Google credential');
  const clientId=process.env.GOOGLE_CLIENT_ID;
  if(!clientId) throw new ApiError(503,'Google sign-in unavailable');
  try {
    const ticket=await new OAuth2Client(clientId).verifyIdToken({idToken:credential,audience:clientId});
    const payload=ticket.getPayload();
    if(!payload?.sub||!payload.email||payload.email_verified!==true) throw Error();
    return payload;
  } catch {throw ApiError.unauthorized('Google identity verification failed');}
}
export async function authenticateWithGoogle({credential,role}) {
  const p=await verifyGoogleCredential(credential);
  const email=p.email.toLowerCase().trim();
  const existing=await User.findOne({googleId:p.sub});
  if(existing){
    if(existing.isActive!==true||existing.role==='admin') throw ApiError.unauthorized('Authentication failed');
    return {user:existing};
  }
  // Do not merge an existing password/email account solely by matching its email.
  if(await User.exists({email})) throw new ApiError(409,'An account already exists. Sign in using its original method; contact support to link Google.');
  if(!role) return {requiresRoleSelection:true,googleProfile:{name:p.name||email.split('@')[0],email,picture:p.picture}};
  if(!['customer','worker'].includes(role)) throw ApiError.badRequest('Invalid role');
  // For new non-Gmail/non-Workspace accounts, Google may not control the underlying mailbox.
  if(!email.endsWith('@gmail.com')&&!p.hd) throw ApiError.badRequest('Use email OTP for this email address');
  const user=await createVerifiedUser({name:(p.name||email.split('@')[0]).slice(0,50),email,googleId:p.sub,emailVerifiedAt:new Date(),avatar:p.picture||'',role,isActive:true});
  return {user,created:true};
}
