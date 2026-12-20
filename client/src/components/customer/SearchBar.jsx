import React, { useRef, useState } from 'react';
import { Search, MapPin, LocateFixed } from 'lucide-react';
import {detectServiceCity,saveServiceCity} from '../../utils/serviceLocation';

export default function SearchBar({onSearch,initialQuery='',initialLocation='',onLocationDetected}) {
  const [query,setQuery]=useState(initialQuery),[location,setLocation]=useState(initialLocation);
  const [busy,setBusy]=useState(false),[notice,setNotice]=useState('');
  // If the user edits the city while detecting it, never overwrite their input.
  const editVersion=useRef(0);
  function submit(e) {
    e.preventDefault();
    editVersion.current++;
    saveServiceCity(location);
    onSearch?.({search:query,location});
  }
  async function locate() {
    if(busy)return;
    const version=editVersion.current;
    setBusy(true);setNotice('');
    try {
      const {city,approximate}=await detectServiceCity();
      if(version!==editVersion.current)return;
      setLocation(city);
      if (approximate) {
        setNotice('Nearby city: '+city+' (approximate). Check or edit it before searching.');
        return;
      }
      saveServiceCity(city);
      setNotice('Detected city: '+city);
      onLocationDetected?.({search:query,location:city});
    } catch(error) {if(version!==editVersion.current)return;setNotice(error?.message?.includes('manually')||error?.message?.includes('instead')?error.message:'Could not detect your city. Enter it manually.');}
    finally {setBusy(false);}
  }
  return <div className="market-search">
    <form onSubmit={submit} className="search-bar-container">
      <div className="search-input-box"><Search size={20} aria-hidden="true"/><input type="text" aria-label="Service or skill" maxLength={100} placeholder="Service or skill" value={query} onChange={e=>setQuery(e.target.value)}/></div>
      <div className="search-divider"/>
      <div className="search-input-box"><MapPin size={20} aria-hidden="true"/><input type="text" aria-label="City or area" maxLength={100} placeholder="City or area" value={location} onChange={e=>{editVersion.current++;setLocation(e.target.value);setNotice('');}}/></div>
      <button type="submit" className="btn btn-primary search-submit">Search</button>
    </form>
    <div className="location-tools">
      <button type="button" className="location-detect" onClick={locate} disabled={busy}><LocateFixed size={18}/>{busy?'Detecting city…':'Use my location'}</button>
      <span className="location-privacy">Shares GPS with BigDataCloud to identify your city.</span>
    </div>
    {notice&&<p className="location-notice" role="status">{notice}</p>}
  </div>;
}
