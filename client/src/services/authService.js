import api,{setAccessToken,refreshAuth} from './api';
const authenticate=async(path,body)=>{
  const data=await api.post(path,body);
  if(data.token)setAccessToken(data.token);
  return data;
};
export const authService={
  sendOTP:data=>api.post('/auth/otp/send',data),
  verifyOTP:data=>authenticate('/auth/otp/verify',data),
  googleAuth:data=>authenticate('/auth/google',data),
  login:data=>authenticate('/auth/login',data),
  register:data=>authenticate('/auth/register',data),
  getCurrentUser:()=>api.get('/auth/me'),
  restore:async()=>{await refreshAuth();return api.get('/auth/me');},
  logout:async()=>{try{await api.post('/auth/logout');}finally{setAccessToken(null);}}
};
export default authService;
