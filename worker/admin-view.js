import React from "react";
import { renderToStaticMarkup } from "react-dom/server.edge";

const h = React.createElement;
const sections = [
  { name: "Development journal", detail: "Manage studio updates and devlogs.", href: "/admin/blog", link: "Manage posts", phase: "Publishing available", icon: "journal" },
  { name: "Artwork & media", detail: "Upload images and replace project artwork.", href: "/admin/media", link: "Manage media", phase: "Available", icon: "image" },
  { name: "Minecraft mod manager", detail: "Add new mods and nested documentation sections.", href: "/admin/wiki/mods", link: "Manage mods", phase: "Available", icon: "mods" },
  { name: "Minecraft wiki", detail: "Write guides, recipes and mod documentation.", href: "/admin/wiki", link: "Manage wiki", phase: "Available", icon: "journal" },
  { name: "Games", detail: "Manage game pages, descriptions and release status.", href: "/games.html", link: "View games", phase: "Editing · planned", icon: "game" },
  { name: "Mods", detail: "Manage mod listings and build information.", href: "/mods.html", link: "View mods", phase: "Editing · planned", icon: "mods" },
  { name: "Downloads", detail: "Manage links and distribution for releases.", href: "/downloads.html", link: "View downloads", phase: "Distribution · planned", icon: "download" },
  { name: "Cybersecurity", detail: "Maintain lab notes and cybersecurity portfolio.", href: "/cybersecurity.html", link: "View cybersecurity", phase: "Content editing · planned", icon: "shield" },
];

const iconPaths = {
  journal: "M4 4h15v16H4z M8 8h7 M8 12h7 M8 16h4",
  image: "M3 4h18v16H3z M4 17l5-5 4 4 3-3 4 4 M15 8h.1",
  game: "M7 9h10l4 7-2 3-5-3h-4l-5 3-2-3z M8 11v4 M6 13h4 M16 12h.1 M18 14h.1",
  mods: "M12 3l9 5-9 5-9-5z M3 12l9 5 9-5 M3 16l9 5 9-5",
  download: "M12 3v12 M7 10l5 5 5-5 M4 17v4h16v-4",
  shield: "M12 2l9 4v6c0 5-4 8-9 10-5-2-9-5-9-10V6z M8 12l3 3 5-6",
};

function Icon({ name }) {
  return h("svg", { viewBox: "0 0 24 24", width: 24, height: 24, fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true }, h("path", { d: iconPaths[name] }));
}
function Brand() {
  return h("a", { className: "brand", href: "/admin" },
    h("img", { src: "/assets/mark.svg", width: 40, height: 40, alt: "" }),
    h("span", null, "CYBERTRACE", h("b", null, "STUDIOS")));
}
function ModuleCard({ section }) {
  return h("article", { className: "module" },
    h("div", { className: "module-top" }, h("span", { className: "module-icon" }, h(Icon, { name: section.icon })), h("span", { className: "phase" }, section.phase)),
    h("h3", null, section.name),
    h("p", null, section.detail),
    h("a", { className: "module-link", href: section.href }, section.link));
}
function Dashboard({ identity }) {
  const expiration = new Date(identity.expiresAt * 1000).toISOString().replace("T", " ").slice(0, 16) + " UTC";
  return h("div", { className: "shell" },
    h("aside", { className: "sidebar" }, h(Brand),
      h("span", { className: "workspace-label" }, "Studio administration"),
      h("nav", { "aria-label": "Administrator navigation" },
        h("a", { href: "/admin", "aria-current": "page" }, "Overview"),
        h("a", { href: "/admin/blog" }, "Development journal"),
        h("a", { href: "/admin/media" }, "Artwork & media"),
        h("a", { href: "/admin/wiki" }, "Wiki manager"),
        h("a", { href: "/admin/wiki/mods" }, "Mod manager"),
        h("a", { href: "#content" }, "Content modules"),
        h("a", { href: "#security" }, "Security & session"),
        h("a", { href: "/" }, "Public website")),
      h("div", { className: "sidebar-footer" }, "CyberTrace Studios", h("span", null, "Admin console · v3.7.1"))),
    h("div", { className: "workspace" },
      h("header", { className: "topbar" },
        h("div", { className: "crumb" }, "Administration", h("span", null, " / "), "Overview"),
        h("a", { className: "button secondary", href: "/cdn-cgi/access/logout" }, "Sign out")),
      h("main", { id: "main" },
        h("div", { className: "intro" },
          h("span", { className: "verified" }, h("span", { className: "dot", "aria-hidden": true }), "Verified administrator"),
          h("h1", null, "Studio dashboard"),
          h("p", null, "The secure foundation for managing CyberTrace Studios.")),
        h("section", { className: "session-panel", id: "security", "aria-labelledby": "security-heading" },
          h("div", { className: "section-heading" },
            h("div", { className: "security-title" }, h("span", { className: "module-icon" }, h(Icon, { name: "shield" })), h("div", null, h("h2", { id: "security-heading" }, "Session protection"), h("p", null, "Cloudflare Access • Server-validated token"))),
            h("span", { className: "verified small" }, "Authenticated")),
          h("dl", { className: "session-details" },
            h("div", null, h("dt", null, "Authorized account"), h("dd", null, identity.email)),
            h("div", null, h("dt", null, "Token expires"), h("dd", null, expiration)),
            h("div", null, h("dt", null, "Access scope"), h("dd", null, "Administrator"))),
          h("div", { className: "session-actions" }, h("a", { className: "button primary", href: "/api/admin/session", target: "_blank", rel: "noopener noreferrer" }, "Verify API session"), h("p", null, "Opens a protected, read-only API check. It may ask you to authenticate separately."))),
        h("section", { id: "content", "aria-labelledby": "content-heading" },
          h("div", { className: "section-heading content-heading" }, h("div", null, h("h2", { id: "content-heading" }, "Content modules"), h("p", null, "Manage the development journal, artwork library and Minecraft wiki. Other content editing is planned."))),
          h("div", { className: "module-grid" }, sections.map(section => h(ModuleCard, { section, key: section.name })))),
        h("footer", null, "CyberTrace Studios", h("span", null, "v3.7.1 · Studio content")))));
}

export function renderDashboard(identity) {
  return "<!doctype html>" + renderToStaticMarkup(h("html", { lang: "en" },
    h("head", null,
      h("meta", { charSet: "utf-8" }),
      h("meta", { name: "viewport", content: "width=device-width, initial-scale=1" }),
      h("meta", { name: "robots", content: "noindex, nofollow" }),
      h("title", null, "Studio Administration | CyberTrace Studios"),
      h("link", { rel: "icon", href: "/assets/mark.svg", type: "image/svg+xml" }),
      h("link", { rel: "stylesheet", href: "/assets/admin.css" })),
    h("body", null, h("a", { className: "skip", href: "#main" }, "Skip to content"), h(Dashboard, { identity }))));
}
