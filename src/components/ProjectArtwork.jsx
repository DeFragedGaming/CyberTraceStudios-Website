import React from "react";
import artwork from "../artwork.json";

export default function ProjectArtwork({slug, title, detail = false, thumbnail = false}) {
  const src = artwork[slug];
  const className = thumbnail ? "release-thumb" : "art";
  if (src) return <div className={`${className} real-art${detail ? " real-art-detail" : ""}`}>
    <img src={src} alt={`${title} promotional artwork`} loading="lazy" decoding="async"/>
  </div>;
  return <div className={`${className} pending-art`} aria-label={`${title}: artwork pending`}>
    {!thumbnail && <><span className="pending-art-title">{title}</span><span className="pending-art-label">Artwork pending</span></>}
  </div>;
}
