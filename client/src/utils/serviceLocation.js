const key = 'gigmatch_service_city';

// Store only the user-selected city for the current browser tab. No GPS data.
export function readServiceCity() {
  try { return sessionStorage.getItem(key) || ''; } catch { return ''; }
}
export function saveServiceCity(city) {
  try { const value=city.trim().slice(0,100); if(value) sessionStorage.setItem(key,value); else sessionStorage.removeItem(key); } catch {}
}
export async function detectServiceCity() {
  if (!window.isSecureContext || !navigator.geolocation) throw new Error('Location detection needs HTTPS and a supported browser. Enter your city instead.');
  const position = await new Promise((resolve,reject)=>{
    navigator.geolocation.getCurrentPosition(resolve,err=>reject(new Error(err.code===1?'Location permission denied. Enter your city manually.':'Could not get your location. Enter your city manually.')),{
      enableHighAccuracy:false, timeout:10000, maximumAge:0
    });
  });
  const {latitude,longitude}=position.coords;
  const query=new URLSearchParams({latitude:String(latitude),longitude:String(longitude),localityLanguage:'en'});
  // Direct, consented client-side request; never forward GPS coordinates to GigMatch.
  const response=await fetch('https://api.bigdatacloud.net/data/reverse-geocode-client?'+query,{
    signal:AbortSignal.timeout(10000), credentials:'omit', referrerPolicy:'no-referrer', cache:'no-store'
  });
  if(!response.ok) throw new Error('Could not identify your city. Enter it manually.');
  const data=await response.json();
  const city=[data.city,data.locality].find(value=>typeof value==='string'&&value.trim());
  if(!city) throw new Error('City not found. Enter it manually.');
  return city.trim().slice(0,100);
}
