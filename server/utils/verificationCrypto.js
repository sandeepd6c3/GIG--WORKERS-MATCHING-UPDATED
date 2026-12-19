import crypto from 'node:crypto';
import ApiError from './ApiError.js';
function key(){
  const value=process.env.VERIFICATION_ENCRYPTION_KEY;
  if(!value||!/^[a-f0-9]{64}$/i.test(value))throw new ApiError(503,'Private verification storage is not configured');
  return Buffer.from(value,'hex');
}
export function encryptDocument(buffer,type){
  const allowed=type==='application/pdf'&&buffer.subarray(0,5).toString()==='%PDF-'||type==='image/jpeg'&&buffer[0]===255&&buffer[1]===216&&buffer[2]===255||type==='image/png'&&buffer.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
  if(!allowed||buffer.length>2*1024*1024)throw ApiError.badRequest('Only PDF, JPEG or PNG files up to 2 MB are accepted');
  const iv=crypto.randomBytes(12),cipher=crypto.createCipheriv('aes-256-gcm',key(),iv);
  return {ciphertext:Buffer.concat([cipher.update(buffer),cipher.final()]),iv,tag:cipher.getAuthTag(),mimeType:type};
}
export function decryptDocument(document){
  const decipher=crypto.createDecipheriv('aes-256-gcm',key(),document.iv);decipher.setAuthTag(document.tag);
  return Buffer.concat([decipher.update(document.ciphertext),decipher.final()]);
}
