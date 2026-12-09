import React from "react";

export default function Page404() {
  return (
    <main id={"main"}><section className={"wrap pagehead"}><span className={"eyebrow"}><i></i>{" 404 / NOT FOUND"}</span><h1>{"Lost in the system?"}</h1><p>{"This page may have moved or not yet exist."}</p></section><section className={"wrap section compact"}><a className={"btn primary"} href={"/index.html"}>{"Return home →"}</a></section></main>
  );
}
