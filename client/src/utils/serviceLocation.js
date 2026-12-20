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
    navigator.geolocation.getCurrentPosition(resolve,err=>reject(new Error(err.code===1?'Allow location in your browser’s site settings or enter your city manually.':'Could not get your location. Enter your city manually.')),{
      enableHighAccuracy:false, timeout:10000, maximumAge:0
    });
  });
  const {latitude,longitude}=position.coords;
  const query=new URLSearchParams({latitude:String(latitude),longitude:String(longitude),localityLanguage:'en'});
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const response = await fetch('https://api.bigdatacloud.net/data/reverse-geocode-client?' + query, {
      signal: controller.signal, credentials:'omit', referrerPolicy:'no-referrer', cache:'no-store'
    });
    if (response.ok) {
      const data = await response.json();
      const city = [data.city, data.locality].find(v => typeof v === 'string' && v.trim());
      if (city) return {city:city.trim().slice(0,100), approximate:false};
    }
  } catch {
    // Browser privacy filters and network failures can block reverse geocoding.
  } finally {
    clearTimeout(timer);
  }
  // Download public town centres only on failure. Coordinates stay in memory.
  if (position.coords.accuracy <= 10000 && latitude >= 6 && latitude <= 38 && longitude >= 68 && longitude <= 98) {
    try {
      const response = await fetch('/india-cities.json');
      if (response.ok) {
        const city = nearestCity(await response.json(), latitude, longitude);
        if (city) return {city, approximate:true};
      }
    } catch {
      // Manual entry remains available if the local directory cannot load.
    }
  }
  throw new Error('Location received, but no city was found. Enter your city manually.');
}

// Short-distance approximation in km, bounded to avoid guessing distant cities.
function nearestCity(cities, latitude, longitude) {
  const scale = Math.cos(latitude * Math.PI / 180);
  let closest = '', limit = 15;
  for (const [name, lat, lon] of cities) {
    const distance = 111.2 * Math.hypot(latitude - lat, (longitude - lon) * scale);
    if (distance < limit) {
      closest = name;
      limit = distance;
    }
  }
  return closest;
}
