import ProjectArtwork from "../components/ProjectArtwork.jsx";
import React from "react";

export default function PageTheUnwrittenOath() {
  return (
    <main id={"main"}><section className={"wrap pagehead"}><span className={"eyebrow"}><i></i>{" GAMES / IN DEVELOPMENT"}</span><h1>{"The Unwritten Oath"}</h1><p>{"A tabletop-inspired role-playing game exploring procedural worlds, professions, character progression and narrative campaigns."}</p></section><section className={"wrap section compact detail"}><div><ProjectArtwork slug="the-unwritten-oath" title="The Unwritten Oath" detail/><div className={"panel"}><h2>{"Project overview"}</h2><p>{"A tabletop-inspired role-playing game exploring procedural worlds, professions, character progression and narrative campaigns."}</p><h3>{"Features & development focus"}</h3><ul><li>{"Procedural fantasy world"}</li><li>{"Gathering and character professions"}</li><li>{"Campaign and tactical combat vision"}</li></ul></div></div><aside className={"panel"}><span className={"eyebrow"}>{"PROJECT INFORMATION"}</span><h2>{"The Unwritten Oath"}</h2><dl><dt>{"Category"}</dt><dd>{"Fantasy RPG"}</dd><dt>{"Technology"}</dt><dd>{"Unity · C#"}</dd><dt>{"Status"}</dt><dd>{"In development"}</dd></dl><div className={"stack"}><p className={"note"}>{"No public download linked yet. Check the devlog for future release information."}</p></div><a className={"textlink"} href={"/games.html"}>{"← Back to games"}</a></aside></section></main>
  );
}
