import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { generateKeyPair, exportJWK, SignJWT } from "jose";
import { createAuthenticator } from "../worker/auth.js";
import { createWorker } from "../worker/index.js";
import { renderDashboard } from "../worker/admin-view.js";

const host = "https://cybertracestudios.com";
const env = {
  ACCESS_TEAM_DOMAIN: "https://test-team.cloudflareaccess.com",
  ACCESS_ADMIN_AUD: "a".repeat(64),
  ACCESS_API_AUD: "b".repeat(64),
  ADMIN_EMAIL: "owner@example.com",
  ASSETS: { fetch: async request => new Response("public:" + new URL(request.url).pathname) }
};
const { publicKey, privateKey } = await generateKeyPair("RS256");
const wrongKeys = await generateKeyPair("RS256");
const jwk = { ...(await exportJWK(publicKey)), kid: "test-key", use: "sig", alg: "RS256" };
let keyFetchCount = 0;
const authenticate = createAuthenticator({ fetchKeys: async url => {
  assert.equal(String(url), env.ACCESS_TEAM_DOMAIN + "/cdn-cgi/access/certs");
  keyFetchCount++;
  return Response.json({ keys: [jwk] });
} });
const worker = createWorker({ authenticate });
const now = Math.floor(Date.now() / 1000);

async function makeToken(overrides = {}, key = privateKey, kid = "test-key") {
  const claims = {
    aud: [env.ACCESS_ADMIN_AUD],
    iss: env.ACCESS_TEAM_DOMAIN,
    sub: "owner-subject",
    email: env.ADMIN_EMAIL,
    type: "app",
    iat: now,
    nbf: now - 1,
    exp: now + 3000,
    ...overrides,
  };
  for (const k of Object.keys(claims)) if (claims[k] === undefined) delete claims[k];
  return new SignJWT(claims).setProtectedHeader({ alg: "RS256", kid }).sign(key);
}
const admin = await makeToken();
const api = await makeToken({ aud: [env.ACCESS_API_AUD] });
function req(path, token, opts = {}) {
  const hdr = { ...opts.headers };
  if (token) hdr["Cf-Access-Jwt-Assertion"] = token;
  return worker.fetch(new Request((opts.origin || host) + path, { method: opts.method || "GET", headers: hdr }), opts.env || env);
}

test("public routes stay public without authentication", async () => {
  for (const path of ["/", "/games.html", "/cybersecurity.html", "/assets/mark.svg", "/blog.html"]) {
    const r = await req(path);
    assert.equal(r.status, 200);
    assert.equal(await r.text(), "public:" + path);
  }
});
test("no Access header denies page and API", async () => {
  for (const path of ["/admin", "/admin/", "/admin/test", "/admin.html", "/api/admin", "/api/admin/session"]) assert.equal((await req(path)).status, 403, path);
});
test("forged identity header and cookie alone are not trusted", async () => {
  const r = await req("/admin", null, { headers: { "Cf-Access-Authenticated-User-Email": env.ADMIN_EMAIL, Cookie: "CF_Authorization=" + admin } });
  assert.equal(r.status, 403);
});
test("authentic admin token yields React dashboard", async () => {
  const r = await req("/admin", admin);
  assert.equal(r.status, 200);
  const html = await r.text();
  assert.match(html, /Studio dashboard/);
  assert.match(html, /owner@example.com/);
  assert.match(html, /cdn-cgi\/access\/logout/);
  assert.match(html, /Verify API session/);
  assert.match(html, /artwork library and Minecraft wiki/);
  assert.doesNotMatch(html, /<script/);
  assert.ok(r.headers.get("Content-Type").includes("text/html"));
});
test("authentic API token yields verified identity JSON", async () => {
  const r = await req("/api/admin/session", api);
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), {
    authenticated: true, email: env.ADMIN_EMAIL, expiresAt: new Date((now + 3000) * 1000).toISOString(), release: "3.7.1", mode: "read-only"
  });
});
test("page and API audience tags cannot be interchanged", async () => {
  assert.equal((await req("/admin", api)).status, 403);
  assert.equal((await req("/api/admin/session", admin)).status, 403);
});
test("wrong issuer is rejected", async () => {
  assert.equal((await req("/admin", await makeToken({ iss: "https://wrong-team.cloudflareaccess.com" }))).status, 403);
});
test("expired, missing expiry, future nbf, and future issuance are rejected", async () => {
  for (const claims of [{ exp: now - 5 }, { exp: undefined }, { nbf: now + 300 }, { iat: now + 300 }])
    assert.equal((await req("/admin", await makeToken(claims))).status, 403);
});
test("unapproved email is denied even with a valid signature", async () => {
  assert.equal((await req("/admin", await makeToken({ email: "attacker@example.com" }))).status, 403);
});
test("missing identity / inappropriate token type are denied", async () => {
  for (const claims of [{ email: undefined }, { sub: undefined }, { type: "org" }, { type: undefined }])
    assert.equal((await req("/admin", await makeToken(claims))).status, 403);
});
test("forged signature, malformed JWT and unknown signing key rejected", async () => {
  for (const token of [await makeToken({}, wrongKeys.privateKey), "not-a-jwt", await makeToken({}, privateKey, "unknown")]) {
    assert.equal((await req("/admin", token)).status, 403);
  }
});
test("alternate hostnames and non-HTTPS cannot expose admin even with valid token", async () => {
  for (const origin of ["https://www.cybertracestudios.com", "https://cybertracestudios-website.cybertracestudios.workers.dev", "https://preview.example.workers.dev", "http://cybertracestudios.com"]) {
    assert.equal((await req("/admin", admin, { origin })).status, 403, origin);
    assert.equal((await req("/api/admin/session", api, { origin })).status, 403, origin);
  }
});
test("admin aliases do not serve private data", async () => {
  for (const path of ["/%61dmin", "/ADMIN", "/admin.html", "/admin/test", "/admin//test"])
    assert.equal((await req(path, admin)).status, 404, path);
  assert.equal((await req("/api/admin/not-implemented", api)).status, 404);
});
test("the session API remains read-only", async () => {
  for (const method of ["POST", "PUT", "PATCH", "DELETE", "OPTIONS"]) {
    const r = await req("/api/admin/session", api, { method });
    assert.equal(r.status, 405, method);
    assert.equal(r.headers.get("Allow"), "GET, HEAD");
  }
});
test("protected responses are never cacheable or indexable", async () => {
  for (const r of [await req("/admin", admin), await req("/api/admin/session", api), await req("/admin"), await req("/admin/unknown", admin)]) {
    assert.match(r.headers.get("cache-control"), /no-store/);
    assert.equal(r.headers.get("cloudflare-cdn-cache-control"), "no-store");
    assert.equal(r.headers.get("X-Frame-Options"), "DENY");
    assert.equal(r.headers.get("X-Robots-Tag"), "noindex, nofollow");
    assert.match(r.headers.get("Content-Security-Policy"), /frame-ancestors 'none'/);
    assert.equal(r.headers.get("Access-Control-Allow-Origin"), null);
  }
});
test("HEAD returns no protected body", async () => {
  const r = await req("/api/admin/session", api, { method: "HEAD" });
  assert.equal(r.status, 200);
  assert.equal(await r.text(), "");
});
test("missing configuration fails closed", async () => {
  for (const key of ["ACCESS_TEAM_DOMAIN", "ACCESS_ADMIN_AUD", "ADMIN_EMAIL"]) {
    assert.equal((await req("/admin", admin, { env: { ...env, [key]: undefined } })).status, 403);
  }
  assert.equal((await req("/api/admin/session", api, { env: { ...env, ACCESS_API_AUD: undefined } })).status, 403);
});
test("signing-key endpoint outage fails closed", async () => {
  const failWorker = createWorker({ authenticate: createAuthenticator({ fetchKeys: async () => { throw new Error("network unavailable"); } }) });
  const r = await failWorker.fetch(new Request(host + "/admin", { headers: { "Cf-Access-Jwt-Assertion": admin } }), env);
  assert.equal(r.status, 403);
});
test("key cache reuses signing keys", () => assert.equal(keyFetchCount, 1));
test("React safely escapes identity display values", () => {
  const html = renderDashboard({ email: '<script>alert("x")</script>', expiresAt: now + 10 });
  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /&lt;script&gt;/);
});
test("deployment uses separate audiences, protected route priority and no preview bypass", () => {
  const config = JSON.parse(readFileSync(new URL("../wrangler.jsonc", import.meta.url), "utf8"));
  assert.equal(config.name, "cybertracestudios-website");
  assert.equal(config.workers_dev, false);
  assert.equal(config.preview_urls, false);
  assert.deepEqual(config.assets.run_worker_first, ["/admin*", "/api/admin*", "/api/blog", "/blog/*", "/wiki", "/wiki/*", "/media/*", "/api/artwork"]);
  assert.equal(config.keep_vars, true);
  assert.equal(Object.hasOwn(config, "vars"), false);
  assert.deepEqual(config.secrets.required, ["ACCESS_TEAM_DOMAIN", "ACCESS_ADMIN_AUD", "ACCESS_API_AUD", "ADMIN_EMAIL"]);
});
test("no protected HTML or identity data in public build", () => {
  assert.ok(!existsSync(new URL("../admin.html", import.meta.url)));
  assert.ok(!existsSync(new URL("../public/admin", import.meta.url)));
  const dist = new URL("../dist/", import.meta.url);
  if (existsSync(dist)) {
    assert.ok(!readdirSync(dist).some(name => /^admin(?:\.html)?$|^api$/i.test(name)));
    const staticFiles = readdirSync(new URL("assets/", dist)).filter(x => x.endsWith(".js"));
    for (const file of staticFiles) {
      const src = readFileSync(new URL("assets/" + file, dist), "utf8");
      assert.doesNotMatch(src, /Cf-Access-Jwt-Assertion|ACCESS_ADMIN_AUD|ACCESS_API_AUD|Studio dashboard/);
    }
  }
});
