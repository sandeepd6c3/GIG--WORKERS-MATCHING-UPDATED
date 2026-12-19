import crypto from 'node:crypto';
export function verifySignature(secret,message,signature){
  if(!secret||typeof signature!=='string'||!/^[a-f0-9]{64}$/i.test(signature))return false;
  const expected=crypto.createHmac('sha256',secret).update(message).digest();
  return crypto.timingSafeEqual(expected,Buffer.from(signature,'hex'));
}
export function capturedPaymentMatches(payment,booking){
  return payment.status==='captured'&&payment.order_id===booking.razorpayOrderId&&payment.currency==='INR'&&payment.amount===Math.round(booking.totalAmount*100)&&typeof payment.id==='string';
}
