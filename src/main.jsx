import React from "react";
import { createRoot } from "react-dom/client";
import Header from "./components/Header.jsx";
import Footer from "./components/Footer.jsx";
import "./site.css";
import Page404 from "./pages/404.jsx";
import PageAbout from "./pages/about.jsx";
import PageAgeOfWilderness from "./pages/age-of-wilderness.jsx";
import PageBlog from "./pages/blog.jsx";
import PageCheckingIn from "./pages/checking-in-on-development.jsx";
import PageCybersecurity from "./pages/cybersecurity.jsx";
import PageCybertraceCore from "./pages/cybertrace-core.jsx";
import PageDownloads from "./pages/downloads.jsx";
import PageFarmingMasterySurvival from "./pages/farming-mastery-survival.jsx";
import PageGames from "./pages/games.jsx";
import PageIndex from "./pages/index.jsx";
import PageIndustrialFrontier from "./pages/industrial-frontier.jsx";
import PageMods from "./pages/mods.jsx";
import PagePrecisionBoundaries from "./pages/precision-boundaries.jsx";
import PageResume from "./pages/resume.jsx";
import PageStore from "./pages/store.jsx";
import PageTheUnwrittenOath from "./pages/the-unwritten-oath.jsx";

const pages = {
  "404": Page404,
  "about": PageAbout,
  "age-of-wilderness": PageAgeOfWilderness,
  "blog": PageBlog,
  "checking-in-on-development": PageCheckingIn,
  "cybersecurity": PageCybersecurity,
  "cybertrace-core": PageCybertraceCore,
  "downloads": PageDownloads,
  "farming-mastery-survival": PageFarmingMasterySurvival,
  "games": PageGames,
  "index": PageIndex,
  "industrial-frontier": PageIndustrialFrontier,
  "mods": PageMods,
  "precision-boundaries": PagePrecisionBoundaries,
  "resume": PageResume,
  "store": PageStore,
  "the-unwritten-oath": PageTheUnwrittenOath
};
const root = document.getElementById("root");
const page = root.dataset.page;
const Page = pages[page] ?? pages["404"];
function App() { return <><Header page={page} /><Page /><Footer /></>; }
createRoot(root).render(<React.StrictMode><App /></React.StrictMode>);
