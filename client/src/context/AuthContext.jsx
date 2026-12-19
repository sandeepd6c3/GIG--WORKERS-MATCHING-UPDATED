import React,{createContext,useState,useEffect} from 'react';
import authService from '../services/authService';
export const AuthContext=createContext();
export const AuthProvider=({children})=>{
  const [user,setUser]=useState(null),[loading,setLoading]=useState(true);
  useEffect(()=>{
    // Delete legacy browser-persisted authentication credentials.
    localStorage.removeItem('token');localStorage.removeItem('gigmatch_user');
    let cancelled=false;
    const expired=()=>setUser(null);
    window.addEventListener('gigmatch:session-expired',expired);
    authService.restore().then(u=>{if(!cancelled)setUser(u);}).catch(()=>{if(!cancelled)setUser(null);}).finally(()=>{if(!cancelled)setLoading(false);});
    return()=>{cancelled=true;window.removeEventListener('gigmatch:session-expired',expired);};
  },[]);
  const auth=fn=>async data=>{
    const response=await fn(data);
    if(response.user){setUser(response.user);try{setUser(await authService.getCurrentUser());}catch{}}
    return response;
  };
  const logout=async()=>{try{await authService.logout();}catch(e){window.alert('Server logout could not be confirmed. Please reconnect and sign out again.');}finally{setUser(null);}};
  return <AuthContext.Provider value={{user,loading,login:auth(authService.login),register:auth(authService.register),sendOTP:authService.sendOTP,verifyOTPAndAuthenticate:auth(authService.verifyOTP),loginWithGoogle:auth(authService.googleAuth),logout,setUser}}>{children}</AuthContext.Provider>;
};
