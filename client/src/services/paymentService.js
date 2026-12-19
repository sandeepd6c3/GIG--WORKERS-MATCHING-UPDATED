import api from './api';
let checkoutScript;
function loadCheckout(){
  if(window.Razorpay)return Promise.resolve();
  if(!checkoutScript)checkoutScript=new Promise((resolve,reject)=>{
    const script=document.createElement('script');script.src='https://checkout.razorpay.com/v1/checkout.js';
    script.onload=resolve;script.onerror=()=>{checkoutScript=null;script.remove();reject(new Error('Payment checkout could not load'));};
    document.head.appendChild(script);
  });
  return checkoutScript;
}
export async function payBooking(bookingId){
  const {data:order}=await api.post('/payments/create-order',{bookingId});
  await loadCheckout();
  return new Promise((resolve,reject)=>{
    const checkout=new window.Razorpay({key:order.keyId,order_id:order.id,amount:order.amount,currency:order.currency,name:'GigMatch',
      handler:async response=>{try{
        const {data}=await api.post('/payments/verify',{bookingId,razorpayPaymentId:response.razorpay_payment_id,razorpayOrderId:response.razorpay_order_id,razorpaySignature:response.razorpay_signature});resolve(data);
      }catch(e){reject(e);}},
      modal:{ondismiss:()=>reject(new Error('Payment cancelled'))}});
    checkout.on('payment.failed',()=>reject(new Error('Payment failed; please try again')));
    checkout.open();
  });
}
