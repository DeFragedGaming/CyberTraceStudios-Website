import ProjectArtwork from "../components/ProjectArtwork.jsx";
import React from "react";

export default function PageCybertraceCore() {
  return (
    <main id={"main"}><section className={"wrap pagehead"}><span className={"eyebrow"}><i></i>{" MODS / SOURCE REPOSITORY"}</span><h1>{"CyberTrace Core"}</h1><p>{"A Minecraft mod project developed under the CyberTrace identity."}</p></section><section className={"wrap section compact detail"}><div><ProjectArtwork slug="cybertrace-core" title="CyberTrace Core" detail/><div className={"panel"}><h2>{"Project overview"}</h2><p>{"A Minecraft mod project developed under the CyberTrace identity."}</p><h3>{"Features & development focus"}</h3><ul><li>{"NeoForge mod development"}</li><li>{"Source repository"}</li></ul></div></div><aside className={"panel"}><span className={"eyebrow"}>{"PROJECT INFORMATION"}</span><h2>{"CyberTrace Core"}</h2><dl><dt>{"Category"}</dt><dd>{"Minecraft / NeoForge"}</dd><dt>{"Technology"}</dt><dd>{"Java"}</dd><dt>{"Status"}</dt><dd>{"Source repository"}</dd></dl><div className={"stack"}><a className={"btn secondary"} href={"https://github.com/DeFragedGaming/CyberTrace-Core-Mod"}>{"Source repository "}<span aria-hidden={"true"}>{"↗"}</span></a></div><a className={"textlink"} href={"/mods.html"}>{"← Back to mods"}</a></aside></section></main>
  );
}
