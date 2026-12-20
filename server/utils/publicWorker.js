export function publicWorker(w) {
  const doc=typeof w.toObject==='function'?w.toObject():w;
  const {_id,title,skills,bio,hourlyRate,isAvailable,trustTier,location,averageRating,completedJobs,experienceYears,isVerified,verificationMethod,categoryName,reviewsCount,userId}=doc;
  return {_id,title,skills,bio,hourlyRate,isAvailable,trustTier,location,averageRating,rating:averageRating,completedJobs,experienceYears,isVerified,verificationMethod,categoryName,category:categoryName,reviewsCount:reviewsCount||0,name:userId?.name||title,avatar:userId?.avatar||'',userId:userId?{_id:userId._id,name:userId.name,avatar:userId.avatar}:undefined};
}
