import React from "react";

export default function PageAbout() {
  return (
    <main id={"main"}><section className={"wrap pagehead"}><span className={"eyebrow"}><i></i>{" ABOUT THE STUDIO"}</span><h1>{"Independent by design."}</h1><p>{"CyberTrace Studios brings together game development, modding, software engineering and cybersecurity under one identity."}</p></section><section className={"wrap section compact split"}><article className={"panel"}><h2>{"Our approach"}</h2><p>{"Build original experiences, experiment with technology and create useful tools. CyberTrace Studios is an independent development identity led by Matthew Hammel."}</p><a className={"textlink"} href={"/resume.html"}>{"Meet the developer →"}</a></article><article className={"panel"}><h2>{"Connect"}</h2><p>{"Follow development, access source repositories and explore published projects."}</p><a className={"btn secondary"} href={"https://github.com/DeFragedGaming"}>{"GitHub "}<span aria-hidden={"true"}>{"↗"}</span></a><a className={"btn secondary"} href={"https://cybertrace.itch.io/"}>{"Itch.io "}<span aria-hidden={"true"}>{"↗"}</span></a><a className={"btn secondary"} href={"https://www.linkedin.com/in/matthew-hammel"}>{"LinkedIn "}<span aria-hidden={"true"}>{"↗"}</span></a></article></section></main>
  );
}
