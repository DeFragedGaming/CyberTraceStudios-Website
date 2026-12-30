import React, { useEffect, useState } from "react";
import artwork from "../artwork.json";

let artworkRequest;
function getArtwork(){
  if(!artworkRequest) artworkRequest=fetch("/api/artwork",{credentials:"omit"}).then(r=>r.ok?r.json():{artwork:{}}).then(data=>data.artwork||{}).catch(()=>({}));
  return artworkRequest;
}
export default function ProjectArtwork({slug,title,detail=false,thumbnail=false}) {
  const [overrides,setOverrides]=useState({});
  useEffect(()=>{let active=true;getArtwork().then(data=>{if(active)setOverrides(data[slug]||{});});return()=>{active=false;};},[slug]);
  const secure=value=>typeof value==="string"&&/^\/media\/[0-9a-f-]{36}$/.test(value)?value:null;
  const src=(detail?secure(overrides.banner):null)||secure(overrides.cover)||artwork[slug];
  const screenshot=detail?secure(overrides.screenshot):null;
  const className=thumbnail?"release-thumb":"art";
  const image=src?<div className={`${className} real-art${detail?" real-art-detail":""}`}><img src={src} alt={`${title} promotional artwork`} loading="lazy" decoding="async"/></div>:<div className={`${className} pending-art`} aria-label={`${title}: artwork pending`}>{!thumbnail&&<><span className="pending-art-title">{title}</span><span className="pending-art-label">Artwork pending</span></>}</div>;
  return screenshot?<>{image}<div className="art real-art"><img src={screenshot} alt={`${title} screenshot`} loading="lazy" decoding="async"/></div></>:image;
}
