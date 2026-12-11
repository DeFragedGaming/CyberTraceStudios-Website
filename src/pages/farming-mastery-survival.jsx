import ProjectArtwork from "../components/ProjectArtwork.jsx";
import React from "react";

export default function PageFarmingMasterySurvival() {
  return (
    <main id={"main"}><section className={"wrap pagehead"}><span className={"eyebrow"}><i></i>{" MODS / IN DEVELOPMENT"}</span><h1>{"Farming Mastery Survival"}</h1><p>{"A survival-oriented farming mod built around specialization and restricting equipment choices to a selected playstyle."}</p></section><section className={"wrap section compact detail"}><div><ProjectArtwork slug="farming-mastery-survival" title="Farming Mastery Survival" detail/><div className={"panel"}><h2>{"Project overview"}</h2><p>{"A survival-oriented farming mod built around specialization and restricting equipment choices to a selected playstyle."}</p><h3>{"Features & development focus"}</h3><ul><li>{"Specialization-based gameplay"}</li><li>{"Equipment category restrictions"}</li><li>{"Survival map support in development"}</li></ul></div></div><aside className={"panel"}><span className={"eyebrow"}>{"PROJECT INFORMATION"}</span><h2>{"Farming Mastery Survival"}</h2><dl><dt>{"Category"}</dt><dd>{"Farming Simulator 25"}</dd><dt>{"Technology"}</dt><dd>{"Lua"}</dd><dt>{"Status"}</dt><dd>{"In development"}</dd></dl><div className={"stack"}><p className={"note"}>{"No public download linked yet. Check the devlog for future release information."}</p></div><a className={"textlink"} href={"/mods.html"}>{"← Back to mods"}</a></aside></section></main>
  );
}
