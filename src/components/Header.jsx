import React, { useState, useEffect, useRef } from "react";
const links = [["index", "Home"], ["games", "Games"], ["mods", "Mods"], ["downloads", "Downloads"], ["cybersecurity", "Cybersecurity"], ["blog", "Devlog"], ["resume", "Résumé"]];
export default function Header({ page }) {
  const [open, setOpen] = useState(false);
  const menu = useRef(null);
  useEffect(() => {
    if (!open) return;
    function onKey(event) { if (event.key === "Escape") { setOpen(false); menu.current?.focus(); } }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);
  return <>
    <a className="skip" href="#main">Skip to content</a>
    <header className="header"><div className="navwrap">
      <a className="brand" href="/"><img src="/assets/mark.svg" alt="" width="40" height="40" /><span>CYBERTRACE<b>STUDIOS</b></span></a>
      <button className="menu" ref={menu} aria-expanded={open} aria-controls="nav" onClick={() => setOpen(!open)}>Menu <span>☰</span></button>
      <nav id="nav" className={open ? "open" : undefined} aria-label="Main navigation">
        {links.map(([slug, label]) => <a key={slug} href={slug === "index" ? "/" : `/${slug}.html`} aria-current={page === slug ? "page" : undefined}>{label}</a>)}
      </nav>
      <a className="navgithub" href="https://github.com/DeFragedGaming">GitHub ↗</a>
    </div></header>
  </>;
}
