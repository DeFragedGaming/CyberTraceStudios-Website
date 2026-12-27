import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { getPlatformProxy } from "wrangler";
import { savePost, changeStatus, listPublic, listAudit } from "../worker/blog-store.js";

const { env, dispose } = await getPlatformProxy({ configPath:"wrangler.jsonc", persist:false });
try {
  const db=env.BLOG_DB;
  const statements=readFileSync(new URL("../migrations/0001_blog.sql",import.meta.url),"utf8").trim().split(/;\s*\n\s*\n/).map(s=>s.trim()).filter(Boolean);
  for(const sql of statements) await db.prepare(sql).run();
  const identity={email:"local-test@example.com"};
  const fields={title:"Local D1 workflow test",slug:"local-d1-workflow",excerpt:"Test only",body:"Local test only",category:"Development",tags:"test"};
  const draft=await savePost(db,fields,identity,"draft");
  assert.equal(draft.status,"draft");
  assert.equal((await listPublic(db)).posts.length,0);
  const published=await savePost(db,{...fields,id:draft.id,revision:draft.revision},identity,"publish");
  assert.equal(published.status,"published");
  assert.equal((await listPublic(db)).posts[0].slug,published.slug);
  await assert.rejects(savePost(db,{...fields,id:draft.id,revision:1},identity,"update"),error=>error.status===409);
  await changeStatus(db,{id:published.id,revision:published.revision,intent:"trash"},identity);
  assert.equal((await listPublic(db)).posts.length,0);
  assert.deepEqual((await listAudit(db)).map(a=>a.action),["trashed","published","created-draft"]);
  console.log("Real local D1 binding: migration, draft, publish, public listing, stale revision rejection, trash and audit passed.");
} finally { await dispose(); }
