import mongoose from 'mongoose';
import User from '../models/User.js';
import Worker from '../models/Worker.js';
import ApiError from '../utils/ApiError.js';
import bcrypt from 'bcryptjs';

export async function createVerifiedUser(data) {
  if (!['customer','worker'].includes(data.role)) throw ApiError.badRequest('Invalid role');
  const session=await mongoose.startSession();
  let user;
  try {
    await session.withTransaction(async()=>{
      [user]=await User.create([data],{session});
      if (data.role==='worker') await Worker.create([{userId:user._id,isVerified:false,isAvailable:false}],{session});
    });
    return user;
  } finally {await session.endSession();}
}
export async function registerUser() {
  throw new ApiError(410,'Please use email, mobile OTP or Google to sign up');
}
export async function loginUser({email,password}) {
  if (typeof email!=='string'||typeof password!=='string'||password.length>128) throw ApiError.badRequest('Invalid credentials');
  const user=await User.findOne({email:email.toLowerCase().trim()}).select('+password');
  const valid=user?.password ? await user.matchPassword(password) : (await bcrypt.compare(password,'$2a$10$CwTycUXWue0Thq9StjUM0uJ8E1kS3gHHoP82LGATeSfRee3YQg3nO'),false);
  if (!valid || user.isActive!==true) throw ApiError.unauthorized('Invalid credentials');
  return user;
}
export const findUserById = id => User.findById(id);
export const findWorkerByUserId = id => Worker.findOne({userId:id});
export const findUserByEmail = email => User.findOne({email});
