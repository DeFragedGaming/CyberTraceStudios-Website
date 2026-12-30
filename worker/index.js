import { createAuthenticator } from "./auth.js";
import { renderDashboard } from "./admin-view.js";
import { adminBlog, publicBlog } from "./blog-routes.js";
import { studioAdmin, studioPublic } from "./studio-routes.js";

const canonicalHost = "cybertracestudios.com";
const headers = {
  "Cache-Control": "private, no-store, max-age=0",
  "CDN-Cache-Control": "no-store",
  "Cloudflare-CDN-Cache-Control": "no-store",
  "Pragma": "no-cache",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "no-referrer",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Content-Security-Policy": "default-src 'none'; style-src 'self'; img-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'none'",
  "X-Robots-Tag": "noindex, nofollow",
};

function reply(body, status, format = "text/plain", extra = {}) {
  return new Response(body, {
    status,
    headers: { ...headers, "Content-Type": format + "; charset=utf-8", ...extra },
  });
}
function json(body, status = 200) {
  return reply(JSON.stringify(body), status, "application/json");
}
function pathType(path) {

  const normalized = path.toLowerCase();
  if (normalized.startsWith("/api/admin")) return "api";
  if (normalized.startsWith("/admin")) return "admin";
  return null;
}

export function createWorker({ authenticate = createAuthenticator() } = {}) {
  return {
    async fetch(request, env) {
      const url = new URL(request.url);
      let decoded;
      try { decoded = decodeURIComponent(url.pathname); }
      catch { return reply("Invalid path", 400); }
      const service = pathType(decoded.replaceAll("\\", "/").replace(/\/{2,}/g, "/")) || pathType(url.pathname);
      if (!service) {
        if (url.pathname === "/wiki" || url.pathname.startsWith("/wiki/") || url.pathname === "/api/artwork" || url.pathname.startsWith("/media/")) {
          const response = await studioPublic(request, env, url, reply, json);
          return request.method === "HEAD" ? new Response(null, { status: response.status, headers: response.headers }) : response;
        }
        if (url.pathname === "/api/blog" || url.pathname.startsWith("/blog/") && url.pathname !== "/blog/") {
          const response = await publicBlog(request, env, url, reply, json);
          return request.method === "HEAD" ? new Response(null, { status: response.status, headers: response.headers }) : response;
        }
        return env.ASSETS.fetch(request);
      }

      if (url.hostname !== canonicalHost || url.protocol !== "https:") {
        return reply("Administrator access is available only at https://cybertracestudios.com/admin", 403);
      }

      let identity;
      try { identity = await authenticate(request, env, service); }
      catch {
        return service === "api"
          ? json({ error: "Authentication required" }, 403)
          : reply("Access denied. Open https://cybertracestudios.com/admin and authenticate through Cloudflare Access.", 403);
      }

      if (service === "admin" && (url.pathname === "/admin/wiki" || url.pathname.startsWith("/admin/wiki/") || url.pathname === "/admin/media" || url.pathname.startsWith("/admin/media/"))) {
        const response = await studioAdmin(request, env, identity, url, reply);
        return request.method === "HEAD" ? new Response(null, { status: response.status, headers: response.headers }) : response;
      }

      if (service === "admin" && (url.pathname === "/admin/blog" || url.pathname.startsWith("/admin/blog/"))) {
        const response = await adminBlog(request, env, identity, url, reply);
        return request.method === "HEAD" ? new Response(null, { status: response.status, headers: response.headers }) : response;
      }

      if (request.method !== "GET" && request.method !== "HEAD") {
        return reply("Method not allowed", 405, "text/plain", { Allow: "GET, HEAD" });
      }
      let response;
      if (service === "admin" && (url.pathname === "/admin" || url.pathname === "/admin/")) {
        response = reply(renderDashboard(identity), 200, "text/html");
      } else if (service === "api" && ["/api/admin", "/api/admin/", "/api/admin/session"].includes(url.pathname)) {
        response = json({ authenticated: true, email: identity.email, expiresAt: new Date(identity.expiresAt * 1000).toISOString(), release: "3.7.1", mode: "read-only" });
      } else {
        response = service === "api" ? json({ error: "Not found" }, 404) : reply("Admin page not found", 404);
      }
      return request.method === "HEAD" ? new Response(null, { status: response.status, headers: response.headers }) : response;
    }
  };
}

export default createWorker();
