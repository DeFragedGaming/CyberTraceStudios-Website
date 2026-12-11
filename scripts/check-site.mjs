import { readdirSync, readFileSync, existsSync } from "node:fs";
import assert from "node:assert/strict";
const pages = readdirSync(new URL("../", import.meta.url)).filter(name => name.endsWith(".html"));
assert.equal(pages.length, 17);
for (const file of pages) {
  const html = readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
  const slug = file.slice(0, -5);
  assert.ok(html.includes(`data-page="${slug}"`), file);
  assert.ok(existsSync(new URL(`../src/pages/${slug}.jsx`, import.meta.url)), file);
  const src = readFileSync(new URL(`../src/pages/${slug}.jsx`, import.meta.url), "utf8");
  for (const [, target] of src.matchAll(/href=\{"\/([^"#]+\.html)"\}/g)) assert.ok(pages.includes(target), `${file}: ${target}`);
}
console.log(`Validated ${pages.length} entry pages and internal page links.`);
for (const file of pages) {
  const src = readFileSync(new URL(`../src/pages/${file.slice(0,-5)}.jsx`, import.meta.url), 'utf8');
  for (const [, target] of src.matchAll(/href="\/([^"#]+\.html)"/g)) assert.ok(pages.includes(target), `${file}: ${target}`);
  for (const [, slug] of src.matchAll(/<ProjectArtwork slug="([a-z-]+)"/g)) assert.ok(pages.includes(`${slug}.html`), `${file}: ${slug}`);
}
for (const [, target] of readFileSync(new URL('../src/site.css', import.meta.url),'utf8').matchAll(/url\('\/assets\/([^']+)'\)/g)) assert.ok(existsSync(new URL(`../public/assets/${target}`,import.meta.url)), target);
console.log('Validated literal JSX links and local artwork assets.');

const read = file => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const main = read('src/main.jsx');
for (const file of pages) assert.ok(main.includes(`"${file.slice(0,-5)}":`), `${file} missing React mapping`);
const gameSlugs = ['industrial-frontier','the-unwritten-oath','age-of-wilderness','precision-boundaries','farming-mastery-survival','cybertrace-core'];
for (const file of ['src/pages/index.jsx','src/pages/blog.jsx','src/pages/checking-in-on-development.jsx','src/pages/downloads.jsx','src/components/Header.jsx','src/components/Footer.jsx']) {
  const source = read(file);
  for (const slug of gameSlugs) assert.ok(!source.includes(`/${slug}.html`), `${file} exposes ${slug}`);
}
for (const [slug,type] of [['games','Games'],['mods','Mods']]) assert.ok(read(`src/pages/${slug}.jsx`).includes(`<Releases type="${type}"/>`));
for (const slug of ['index','blog']) assert.ok(read(`src/pages/${slug}.jsx`).includes('/checking-in-on-development.html'));
console.log('Validated studio-first navigation, release category placement and article links.');

const header=read('src/components/Header.jsx');
assert.ok(header.includes('["cybersecurity", "Cybersecurity"]'));
assert.ok(!header.includes('"cybersecurity":"about"'));
for (const path of [...pages, ...pages.map(file=>`src/pages/${file.slice(0,-5)}.jsx`), 'src/components/Header.jsx','src/components/Footer.jsx']) assert.ok(!/\boriginal\b/i.test(read(path)), `${path} contains removed wording`);
assert.ok(read('src/pages/index.jsx').includes('category-security'));
assert.ok(read('src/pages/index.jsx').includes('category-games'));
console.log('Validated hybrid studio branding and first-class cybersecurity navigation.');

const artwork = JSON.parse(read('src/artwork.json'));
for (const [slug, asset] of Object.entries(artwork)) {
  assert.ok(pages.includes(`${slug}.html`), slug);
  assert.match(asset, /^\/assets\/artwork\/[a-z0-9-]+\.(png|jpg|webp)$/);
  assert.ok(existsSync(new URL(`../public${asset}`, import.meta.url)), asset);
}
for (const name of ['industrial-frontier-logo.png','age-of-wilderness-logo.png','age-of-wilderness-key-art.png']) {
  const bytes = readFileSync(new URL(`../public/assets/artwork/${name}`, import.meta.url));
  assert.ok(bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])), name);
}
for (const file of [...pages.map(x=>`src/pages/${x.slice(0,-5)}.jsx`), 'src/main.jsx','src/components/Header.jsx','public/sitemap.xml']) assert.ok(!/project-ascension|ground-zero-reclaimed|Project Ascension|Ground Zero: Reclaimed/i.test(read(file)), file);
assert.equal((read('src/pages/games.jsx').match(/<ProjectArtwork slug=/g)||[]).length, 3);
console.log('Validated artwork manifest, PNG signatures, three active games and removed project routes.');
