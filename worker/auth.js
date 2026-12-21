import { createRemoteJWKSet, customFetch, jwtVerify } from "jose";

const keySets = new Map();

function configFor(env, service) {
  const issuer = env.ACCESS_TEAM_DOMAIN;
  const audience = service === "api" ? env.ACCESS_API_AUD : env.ACCESS_ADMIN_AUD;
  const email = env.ADMIN_EMAIL;
  if (typeof issuer !== "string" || !/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(issuer)
      || typeof audience !== "string" || !/^[a-f0-9]{64}$/.test(audience)
      || typeof email !== "string" || !email.includes("@")) {
    throw new Error("Access configuration incomplete");
  }
  return { issuer, audience, email };
}

export function createAuthenticator({ fetchKeys } = {}) {
  const cache = fetchKeys ? new Map() : keySets;
  return async function authenticate(request, env, service) {
    const { issuer, audience, email } = configFor(env, service);
    const token = request.headers.get("Cf-Access-Jwt-Assertion");
    if (!token || token.length > 16384 || !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token)) {
      throw new Error("Authentication required");
    }
    let keySet = cache.get(issuer);
    if (!keySet) {
      keySet = createRemoteJWKSet(new URL(issuer + "/cdn-cgi/access/certs"), {
        timeoutDuration: 5000,
        cacheMaxAge: 10 * 60 * 1000,
        cooldownDuration: 30 * 1000,
        ...(fetchKeys ? { [customFetch]: fetchKeys } : {})
      });
      cache.set(issuer, keySet);
    }
    const { payload } = await jwtVerify(token, keySet, {
      issuer,
      audience,
      algorithms: ["RS256"],
      requiredClaims: ["exp", "iat", "sub", "email", "type"]
    });

    if (payload.type !== "app" || typeof payload.email !== "string" ||
        payload.email.toLowerCase() !== email.toLowerCase() ||
        typeof payload.sub !== "string" || !payload.sub ||
        !Number.isFinite(payload.iat) || payload.iat > Date.now() / 1000 + 5 ||
        !Number.isFinite(payload.exp)) {
      throw new Error("Identity not authorized");
    }
    return Object.freeze({ email: payload.email, expiresAt: payload.exp });
  };
}
