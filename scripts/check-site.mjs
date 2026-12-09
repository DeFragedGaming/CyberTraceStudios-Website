import { readdirSync, readFileSync, existsSync } from "node:fs";
import assert from "node:assert/strict";
const pages = readdirSync(new URL("../", import.meta.url)).filter(name => name.endsWith(".html"));
assert.equal(pages.length, 18);
for (const file of pages) {
  const html = readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
  const slug = file.slice(0, -5);
  assert.ok(html.includes(`data-page="${slug}"`), file);
  assert.ok(existsSync(new URL(`../src/pages/${slug}.jsx`, import.meta.url)), file);
  const src = readFileSync(new URL(`../src/pages/${slug}.jsx`, import.meta.url), "utf8");
  for (const [, target] of src.matchAll(/href=\{"\/([^"#]+\.html)"\}/g)) assert.ok(pages.includes(target), `${file}: ${target}`);
}
console.log(`Validated ${pages.length} entry pages and internal page links.`);
