# CyberTrace Studios — React website

React 19 + Vite 7 multi-page website. Existing HTML routes are retained; each page renders through React with shared header/footer and CSS.

## Local development (Node.js 22.12+ and Git)

```powershell
npm install
npm test
npm run build
npm run dev
```

Open the URL printed by Vite. Stop with Ctrl+C. Commit the generated package-lock.json; do not commit node_modules or dist.

## Cloudflare Pages

Connect a GitHub repository, branch main, framework React (Vite), command `npm run build`, output `dist`, root repository. Set NODE_VERSION to 22 if needed. Deploy and test the pages.dev address before attaching the domain.

## Editing

Page JSX lives in `src/pages`; shared navigation/footer in `src/components`; styles in `src/site.css`; public files in `public`. Each HTML entry names its page component in the root data-page attribute. Add any new pages to `src/main.jsx` and `public/sitemap.xml`. Existing download links and labs remain external until migrated.

No private resume phone/email included. No direct game binaries or credentials are packaged. Check external release links and portfolio content before publishing.
