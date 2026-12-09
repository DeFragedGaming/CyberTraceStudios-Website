import React from "react";
export default function Footer() {
 return (
<footer><div className={"wrap foot"}><div><a className={"brand"} href={"/index.html"}><img src={"/assets/mark.svg"} alt={""} width={"36"} height={"36"} /><span>{"CYBERTRACE"}<b>{"STUDIOS"}</b></span></a><p>{"Independent development. Built with purpose."}</p></div><div><strong>{"Explore"}</strong><a href={"/games.html"}>{"Games"}</a><a href={"/mods.html"}>{"Mods"}</a><a href={"/downloads.html"}>{"Downloads"}</a></div><div><strong>{"Professional"}</strong><a href={"/cybersecurity.html"}>{"Cybersecurity"}</a><a href={"/resume.html"}>{"Résumé"}</a><a href={"/about.html"}>{"About the studio"}</a></div><div><strong>{"Connect"}</strong><a href={"https://github.com/DeFragedGaming"}>{"GitHub ↗"}</a><a href={"https://cybertrace.itch.io/"}>{"Itch.io ↗"}</a><a href={"https://www.linkedin.com/in/matthew-hammel"}>{"LinkedIn ↗"}</a><a href={"/store.html"}>{"Store"}</a></div></div><div className={"wrap footbase"}><span>{"© 2026 CyberTrace Studios"}</span><span>{"Independent game & software development"}</span></div></footer>
 );
}
