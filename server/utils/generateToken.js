import jwt from 'jsonwebtoken';
export default function generateToken(id, sid) {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) throw new Error('JWT_SECRET configuration invalid');
  return jwt.sign({ sub:String(id), sid:String(sid), typ:'access' },process.env.JWT_SECRET,{
    algorithm:'HS256', expiresIn:process.env.JWT_ACCESS_EXPIRE || '15m',
    issuer:'gigmatch',audience:'gigmatch-api'
  });
}
export {generateToken};
