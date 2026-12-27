import React from "react";
import { LatestJournal } from "../components/JournalPosts.jsx";

export default function PageIndex() {
  return <main id="main" className="studio-home">
    <section className="brand-hero">
      <div className="wrap brand-hero-inner">
        <div className="brand-hero-copy">
          <span className="eyebrow"><i/> INDEPENDENT TECHNOLOGY STUDIO</span>
          <h1>Build worlds.<br/><em>Secure systems.</em></h1>
          <p>CyberTrace Studios is an independent technology studio focused on game development, cybersecurity, software engineering and community-driven projects.</p>
          <div className="actions"><a className="btn primary" href="/games.html">Explore games <span>↗</span></a><a className="btn secondary" href="/cybersecurity.html">Explore cybersecurity <span>→</span></a></div>
          <div className="studio-signature"><span className="signature-line"/> INDEPENDENT STUDIO <span>/</span> GAME DEVELOPMENT / CYBERSECURITY</div>
        </div>
        <div className="brand-visual" aria-hidden="true"><div className="brand-orbit orbit-one"/><div className="brand-orbit orbit-two"/><div className="brand-orbit orbit-three"/><div className="brand-cross"/><img src="/assets/mark.svg" alt=""/><span className="brand-visual-label">CYBERTRACE<span>STUDIOS</span></span><div className="visual-corner top-left"/><div className="visual-corner bottom-right"/></div>
      </div>
    </section>
    <section className="wrap section studio-directory">
      <div className="sectionhead"><div><span className="eyebrow">EXPLORE THE STUDIO</span><h2>Two disciplines. One studio.</h2><p>Creating interactive experiences and building practical security tools.</p></div></div>
      <div className="studio-category-grid">
        <article className="studio-category category-games"><span className="category-number">01 / GAME DEVELOPMENT</span><svg className="discipline-icon" viewBox="0 0 100 100" fill="none" aria-hidden="true"><path d="M29 32h42c10 0 16 8 20 20l5 18c3 11-7 17-15 9L66 64H34L19 79C11 87 1 81 4 70l5-18c4-12 10-20 20-20Z"/><path d="M30 42v20M20 52h20"/><circle cx="67" cy="46" r="3"/><circle cx="78" cy="57" r="3"/></svg><div><h3>Game development</h3><p>Games, immersive worlds, simulation systems and community modifications.</p><div className="discipline-links"><a className="textlink" href="/games.html">Explore games →</a><a className="textlink" href="/mods.html">Explore mods →</a></div></div></article>
        <article className="studio-category category-security"><span className="category-number">02 / CYBERSECURITY</span><svg className="discipline-icon" viewBox="0 0 100 100" fill="none" aria-hidden="true"><path d="M50 8 85 23v27c0 20-15 34-35 44C30 84 15 70 15 50V23Z"/><path d="m37 40-11 12 11 12m26-24 11 12-11 12M56 34 44 70"/></svg><div><h3>Cybersecurity</h3><p>Security research, network defense, automation, technical projects and interactive labs.</p><div className="discipline-links"><a className="textlink" href="/cybersecurity.html">Explore cybersecurity →</a></div></div></article>
      </div>
    </section>
    <section className="studio-news-band"><div className="wrap studio-news-inner"><div><span className="eyebrow">THE STUDIO JOURNAL</span><h2>Behind the scenes.</h2><p>Follow the studio's progress, announcements and development journey.</p><a className="textlink" href="/blog.html">All studio news →</a></div><LatestJournal><article className="news-teaser"><div className="news-meta"><span className="status">Studio news</span><time dateTime="2026-12-08">December 8, 2026</time></div><h3>Checking In: Development and What's Ahead</h3><p>A new home for CyberTrace Studios, a look at ongoing development and what comes next.</p><a className="btn secondary" href="/checking-in-on-development.html">Read article →</a></article></LatestJournal></div></section>
    <section className="wrap section studio-end"><div><span className="eyebrow">INDEPENDENT BY DESIGN</span><h2>Get to know the studio.</h2><p>Meet the developer behind CyberTrace Studios and explore our technical background.</p></div><a className="btn secondary" href="/about.html">About the studio →</a></section>
  </main>;
}
