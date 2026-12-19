import axios from 'axios';
const baseURL=import.meta.env.VITE_API_URL||'/api/v1';
const options={baseURL,withCredentials:true,timeout:15000,headers:{'Content-Type':'application/json'}};
const api=axios.create(options);
const sessionApi=axios.create(options);
let accessToken=null,refreshing=null;
export const setAccessToken=token=>{accessToken=token||null;};
export const refreshAuth=()=>{
  if(!refreshing)refreshing=sessionApi.post('/auth/refresh').then(({data})=>{setAccessToken(data.token);return data;}).catch(e=>{setAccessToken(null);throw e;}).finally(()=>{refreshing=null;});
  return refreshing;
};
api.interceptors.request.use(config=>{
  if(accessToken)config.headers.Authorization='Bearer '+accessToken;
  return config;
});
api.interceptors.response.use(response=>response.data,async error=>{
  const config=error.config;
  if(error.response?.status===401&&config&&!config._retried&&!config.url?.startsWith('/auth/')&&accessToken){
    config._retried=true;
    try{await refreshAuth();return api(config);}
    catch{window.dispatchEvent(new Event('gigmatch:session-expired'));}
  }
  const message=error.response?.data?.message||(error.request?'Unable to connect to the server. Please try again.':'Request failed.');
  const e=new Error(message);e.status=error.response?.status;return Promise.reject(e);
});
export default api;
