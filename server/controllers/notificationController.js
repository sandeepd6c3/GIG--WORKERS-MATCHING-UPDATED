import Notification from '../models/Notification.js';
export async function getNotifications(req,res,next){try{res.json(await Notification.find({userId:req.user._id}).sort({createdAt:-1}).limit(100));}catch(e){next(e);}}
export async function markAsRead(req,res,next){try{await Notification.updateMany({userId:req.user._id,read:false},{$set:{read:true}});res.json({success:true});}catch(e){next(e);}}
