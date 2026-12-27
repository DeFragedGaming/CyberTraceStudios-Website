# CyberTrace Studios — v3.5.0 Development Journal Draft

React/Vite public website with a Cloudflare Worker-rendered React administration dashboard.

## What changed

- Administrator dashboard at `https://cybertracestudios.com/admin`, rendered only after server-side authorization.
- Read-only API session check at `https://cybertracestudios.com/api/admin/session`.
- Cloudflare Access email login, Windows Hello and Google Authenticator are handled by Cloudflare, not by the website. Both MFA methods must be enrolled and allowed by the Access app settings.
- The Worker verifies signed RS256 JWTs using the organization's live public signing keys (via JOSE). It requires the correct issuer, route-specific audience, expiry, token type and approved email. The dashboard's AUD is not accepted by the API, or vice versa.
- Protected data is not stored in the public build; protected responses are uncached and not indexed.
- Public pages, artwork, game/mod lists and cybersecurity content from the supplied v3.3 repository remain intact. A small admin link was added to the footer.
- The development journal at `/admin/blog` supports new posts, private draft saving, formatting-assisted Markdown, server-rendered previews, publishing, editing, unpublishing, trash and restore, categories, tags, automatic timestamps and a private activity log. Published articles appear on the blog and the homepage without rebuilding.
- New article pages have unique slugs, descriptions, canonical URLs and social metadata. Drafts and trash never appear in the public listing or article responses. The original static journal article remains public and is not migrated into the editor.
- Image uploads, media embedding, other content editing and automatic GitHub/itch.io imports are future releases. The existing session API remains read-only; blog writes are handled only by authenticated same-origin administrator form endpoints.

## Before deploying

In Cloudflare Zero Trust > Access controls > Applications, check the two separate self-hosted applications.

| Application | Public destination(s) | Policy |
| --- | --- | --- |
| CyberTrace Studios Admin | `cybertracestudios.com/admin` (including its descendants; add `/admin/*` if needed) | Allow only the approved administrator email |
| Admin API | `cybertracestudios.com/api/admin` (including its descendants; add `/api/admin/*` if needed) | Allow only the approved administrator email |

For both applications: select One-time PIN; explicitly enforce custom MFA with Authenticator application and Biometrics enabled; set a one-hour authentication duration and a one-hour application session. Ensure there is no Bypass policy, public path override, or policy-level MFA disable. The App Launcher is for enrollment and should not use either of these application-specific MFA overrides.

Test each path first in a fresh private window before signing in. The bare path and descendants must prompt. The public homepage must not prompt.

## Private configuration for public repositories

The GitHub repository can remain public. Only the four binding names, not their account-specific values, are declared in `wrangler.jsonc`. The Worker loads their values at runtime from Cloudflare.

Before pushing or deploying, open Workers & Pages > **cybertracestudios-website** > Settings > Variables and Secrets. Create the following four entries using type **Secret**. Add your actual values privately in the Cloudflare dashboard, not in this repository.

| Secret name | Value to supply |
| --- | --- |
| `ACCESS_TEAM_DOMAIN` | Your Access team URL, starting with `https://`, with no trailing slash |
| `ACCESS_ADMIN_AUD` | The Application Audience tag of the dashboard Access application |
| `ACCESS_API_AUD` | The Application Audience tag of the separate admin API Access application |
| `ADMIN_EMAIL` | The exact email allowed by the Access policies |

The audience tags are application identifiers rather than passwords. They are kept outside this source tree by choice. The required secret names are declared in Wrangler; deployment requires the corresponding secrets to exist. `keep_vars: true` preserves dashboard-managed variables, and Wrangler does not overwrite these secrets with hardcoded values. If a previous release installed a Text variable with any of these names, remove or convert the conflicting variable before adding the matching Secret. Do not publish your credentials, tokens, OTP codes, QR codes or private keys. If either Access application is recreated, update the corresponding private secret.

The admin routes fail closed if the configuration is missing or invalid. The public pages remain accessible. If account-specific values were committed in a previous Git commit, removing them in this release does not erase that Git history.

### Cloudflare Worker deployment settings

In Workers & Pages > **cybertracestudios-website**, confirm the existing custom domain(s) are configured and the GitHub integration points to the intended repository/main branch.

- Build command: `npm run build`
- Deploy command: `npx wrangler deploy`
- Root directory: repository root
- Node: 22 or newer (minimum 22.12)

The `wrangler.jsonc` adds the server entrypoint and static asset binding. It intentionally leaves domain routes managed in the dashboard, rather than declaring new DNS records or routes. It explicitly disables the default workers.dev and preview URLs to reduce alternate entry points. Existing public custom domains should remain attached; verify this in the dashboard after deployment. The server also rejects admin requests on any hostname other than the canonical HTTPS apex domain (including www and workers.dev), even with an otherwise valid token. The public site still works on its attached custom domains. If branch preview builds are enabled and depend on workers.dev, disable preview builds or consult Cloudflare settings; do not re-enable a public admin preview.

If your existing deploy command explicitly specifies `--assets=dist`, change it to the command above so Wrangler uses the checked-in configuration. Do not delete the existing Worker or recreate Cloudflare DNS. Do not add a new Worker.

## D1 blog storage setup (before publishing any articles)

This draft uses a Cloudflare D1 database named `cybertrace-studio-blog`, bound as `BLOG_DB`. The configuration declares only the binding and database name, not an account-specific database ID. Use the existing Cloudflare account and Worker. The Wrangler deployment configuration supports automatic resource provisioning for an unassigned D1 binding. Inspect the Git-connected Worker deployment log and its Bindings dashboard to confirm the linked database and actual name. If provisioning is unavailable or ambiguous, stop and check the binding instead of creating duplicate databases or changing Access.

After the first successful deployment, go to **Workers & Pages > cybertracestudios-website > Bindings** and confirm `BLOG_DB` points to the intended D1 database. If the deployment provisioned an automatically named database, use that actual name rather than guessing. With Wrangler authenticated to the correct Cloudflare account, apply the included migration from the repository root:

```powershell
npx wrangler login
npx wrangler d1 list
npx wrangler d1 migrations apply "ACTUAL_DATABASE_NAME" --remote
```

Replace ACTUAL_DATABASE_NAME with the actual database name in the binding. Confirm Wrangler shows the intended database and review the migration prompt. Do not use a different production database. The migration creates the posts and audit tables, indexes and audit triggers. It does not import sample data or modify the existing static archive. Until the binding and migration are ready, the new blog module shows a storage-unavailable message and the original articles remain accessible. Do not publish an article until the production acceptance checks below pass. D1 has a Free plan with usage limits; monitor usage in the dashboard.

## Local Windows PowerShell checks

Extract the ZIP to the root of your existing Git clone, replacing files when asked. Keep its existing `.git` directory. The ZIP contains source files, not built dependencies.

```powershell
git status
npm ci
npm run build
npm test
npm run check:worker
npm run db:local
npm run test:d1
git status
```

`npm run dev` previews the public React pages only. `npm run dev:worker` runs the Worker locally; it deliberately will **not** show the protected dashboard on localhost or accept a development bypass. The owner must use the real HTTPS domain and Access to see it. `npm run check:worker` is a Wrangler deployment dry-run and does not publish. `npm run db:local` applies migrations to the local D1 emulator only. The local database is excluded from Git and the release ZIP. The development journal needs the actual Access session to operate at the canonical HTTPS domain; no authentication bypass is included.

Only after you approve the draft and are ready to provision D1, from the existing repository:

```powershell
git add -A
git diff --cached --stat
git commit -m "v3.5 - Secure development journal and D1 publishing"
git push origin main
```

If Git reports that the branch is behind, do not force push. Stop and review the history before rebasing or merging. Git integration should trigger the Cloudflare build; check its deployment log. Keep your last successful deployment available as a rollback in Cloudflare.

## Acceptance test after deployment (owner)

1. Confirm `https://cybertracestudios.com/`, Games, Mods, Cybersecurity, Blog and artwork still load anonymously.
2. In a new private window, navigate directly to `/admin`. Verify the approved-email login and either Windows Hello or Google Authenticator. A successful login displays the server-rendered dashboard with your verified account and token expiration.
3. Repeat in a new private window with the other MFA method.
4. Use **Verify API session** on the dashboard, or directly open `/api/admin/session`. The API Access application may ask for authentication separately. The result should be JSON with `authenticated: true`, your authorized email, expiration, release and read-only mode. No access token is printed.
5. Open `/admin/test` and `/api/admin/test` in a fresh private window; both must require authentication at Access, and should return a protected 404 when signed in. Verify unauthenticated access to the API is blocked.
6. Test another email address: the Access policy must deny it. Do not send OTPs, cookies or JWTs to anyone.
7. Sign out using the dashboard button (Cloudflare revokes its Access session; revocation propagation may take a short time). Reopen the admin URL and check that authorization is required.
8. Confirm alternate hostnames cannot expose administrator data. The default workers.dev and preview URLs should be disabled. Any www admin requests must be denied by the Worker (or redirect safely to the protected canonical URL before reaching it).

9. Verify the `/admin/blog/new`, `/admin/blog/save`, `/admin/blog/status` and `/admin/blog/audit` paths are protected by the dashboard Access application. Check them without authentication in a fresh private window.
10. Open the journal as an administrator. Create a test article and save it as a draft. Preview it. Verify the title is not present in the anonymous blog listing or homepage and the article URL returns 404. Confirm a private activity log entry exists.
11. Publish only a test article you are comfortable making public. Verify it appears on the blog, homepage and at its article URL without a new Git deployment. Check editing, unpublishing and trash/restore. Unpublish or trash the test article afterwards. Restoring a trashed article returns it to draft status.
12. Check browser and Worker logs for errors and ensure D1 points to the intended database. A Worker rollback does not undo D1 changes.

## Checks and limitations

The included test suite exercises locally generated cryptographic tokens: valid and invalid signatures, missing/expired/future claims, separate audiences, issuer and identity mismatches, forged headers, alternate hosts, read-only methods and cache protection. Public page and artwork validation from v3.3 is retained. The additional journal test suite uses an in-memory SQLite database with the actual migration, signed test tokens and bound SQL to check the content lifecycle, audit triggers, input validation, revision checks, preview privacy, CSRF and safe Markdown. Wrangler local migration and dry-run checks supplement these tests. The separate `npm run test:d1` smoke test exercises the actual D1 emulator in isolated, temporary storage.

A live production sign-in cannot be verified by source/build tests. The deployment additionally depends on Cloudflare Access applications actually enforcing both the email policy and MFA, and serving the signed assertion header. The Worker validates the application token but does not infer which MFA factor was used from it. Cloudflare administers that step. Do not disable MFA to troubleshoot a rejected token. Check the two configured audience identifiers, team domain, email, protected paths and build logs instead.

No private key material is persisted by the website. Account-specific configuration is not embedded in tracked source files, and comments have been removed from the first-party source. Blog writes use the existing validated dashboard identity, same-origin checks, a session-bound anti-CSRF token, validated fields, bound SQL, optimistic revision checks and database audit triggers. The editor limits articles to 30,000 characters and supports formatting-assisted Markdown rather than a full word processor; it has no autosave or image uploads. Trash is recoverable, not a permanent deletion feature. The audit log displays the 25 most recent changes. Other write endpoints must implement equivalent protections before being enabled. Live deployments, provisioning and MFA behavior need owner verification.
