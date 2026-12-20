import User from '../models/User.js';

// Operator-only initialization. No public endpoint, no implicit privilege escalation,
// no password reset or reactivation on subsequent deployments.
export async function bootstrapAdmin(env=process.env) {
 const email=env.ADMIN_EMAIL?.trim().toLowerCase(),password=env.ADMIN_PASSWORD;
 if(!email&&!password)return 'disabled';
 if(!email||!/^\S+@\S+\.\S+$/.test(email)||typeof password!=='string'||password.length<16||Buffer.byteLength(password)>72)throw Error('Admin bootstrap requires a valid email and 16+ character password (max 72 bytes)');
 const existing=await User.findOne({email}).select('role isActive');
 if(existing){
  if(existing.role!=='admin')throw Error('Admin bootstrap cannot change an existing user role');
  if(!existing.isActive)throw Error('Admin bootstrap cannot reactivate an account');
  return 'exists';
 }
 if(await User.exists({role:'admin'}))throw Error('Admin bootstrap only creates the first administrator');
 await User.create({name:'Platform administrator',email,password,role:'admin',isActive:true});
 return 'created';
}
