import React from "react";

export default function PageStore() {
  return (
    <main id={"main"}><section className={"wrap pagehead"}><span className={"eyebrow"}><i></i>{" FUTURE STOREFRONT"}</span><h1>{"CyberTrace Store"}</h1><p>{"A dedicated storefront is planned for the future. In the meantime, find available games and mods in the download center."}</p></section><section className={"wrap section compact"}><div className={"panel"}><h2>{"Explore available releases"}</h2><p>{"No purchases are processed on this website."}</p><a className={"btn primary"} href={"/downloads.html"}>{"Download center →"}</a></div></section></main>
  );
}
