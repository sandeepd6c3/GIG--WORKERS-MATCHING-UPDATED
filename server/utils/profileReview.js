import crypto from 'node:crypto';
import ApiError from './ApiError.js';
export function profileFingerprint(worker,user){
 return crypto.createHash('sha256').update(JSON.stringify([user.name,user.avatar||'',worker.title,worker.categoryName,worker.location,worker.bio,Array.from(worker.skills||[]),worker.experienceYears,worker.hourlyRate])).digest('hex');
}
export function validateReviewProfile(worker,user){
 if(!user.emailVerifiedAt&&!user.phoneVerifiedAt)throw ApiError.badRequest('A verified email or phone is required');
 if(!worker.title||worker.title.trim().length<3||worker.title==='Gig Professional'||!worker.categoryName||!worker.location||worker.location.trim().length<2||!worker.bio||worker.bio.trim().length<20||!worker.skills?.length||!Number.isFinite(worker.hourlyRate)||worker.hourlyRate<=0)throw ApiError.badRequest('Complete your title, service category, location, bio (at least 20 characters), skills and hourly rate before submitting');
}
