import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { getPlatformProxy } from "wrangler";
import { saveMedia,mediaList,artworkList,imageRecord,wikiSave,wikiGet,wikiPublic,wikiStatus,wikiHistory } from "../worker/studio-store.js";
import { catalogList, saveCatalog } from "../worker/wiki-catalog.js";
const {env,dispose}=await getPlatformProxy({configPath:"wrangler.jsonc",persist:false});
try{
 const db=env.BLOG_DB,identity={email:"local-test@example.com"};
 for(const name of ["0001_blog.sql","0002_studio_content.sql","0003_wiki_catalog.sql"]){
  const statements=readFileSync(new URL("../migrations/"+name,import.meta.url),"utf8").trim().split(/;\s*\n\s*\n/).map(s=>s.trim()).filter(Boolean);
  for(const sql of statements)await db.prepare(sql).run();
 }
 const encoded="iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jSxkAAAAASUVORK5CYII=";
 await saveMedia(db,{intent:"upload",title:"Local image",encoded},identity);
 const m=(await mediaList(db))[0];assert.equal(m.status,"private");assert.equal(await imageRecord(db,m.id,true),null);
 await saveMedia(db,{intent:"public",id:m.id},identity);
 await saveMedia(db,{intent:"assign",id:m.id,project:"age-of-wilderness",slot:"cover"},identity);
 assert.equal((await artworkList(db,true))[0].media_id,m.id);
 const fields={project:"ex-materia",slug:"local-test",title:"Local test",kind:"Guide",summary:"Test summary",body:"Local test article",version:"0.1.5",minecraft:"1.21.x",loader:"NeoForge",media_id:m.id,normal_0:"Stick",normal_output:"Test"};
 const id=await wikiSave(db,{...fields,intent:"draft"},identity);
 assert.equal(await wikiPublic(db,"ex-materia","local-test"),null);
 await wikiSave(db,{...fields,id,revision:1,intent:"publish"},identity);
 assert.equal((await wikiPublic(db,"ex-materia","local-test")).title,"Local test");
 await wikiStatus(db,{id,revision:2,intent:"unpublish"},identity);
 await wikiStatus(db,{id,revision:3,intent:"restore-revision",history_revision:1},identity);
 assert.equal((await wikiGet(db,id)).status,"draft");
 assert.equal((await wikiHistory(db,id)).length,4);
 assert.equal((await catalogList(db)).find(p=>p.slug==="skyhaven").parent_slug,"ex-materia");
 await saveCatalog(db,{intent:"save",name:"Local new mod",slug:"local-new-mod",parent_slug:"",description:"Example",status:"draft"},identity);
 assert.equal((await catalogList(db,true)).some(p=>p.slug==="local-new-mod"),false);
 const modId=await wikiSave(db,{...fields,project:"local-new-mod",slug:"new-mod-article",intent:"publish"},identity);
 assert.equal(await wikiPublic(db,"local-new-mod","new-mod-article"),null);
 await saveCatalog(db,{intent:"save",id:"local-new-mod",name:"Local new mod",slug:"local-new-mod",parent_slug:"",description:"Example",status:"public",revision:1},identity);
 assert.equal((await wikiPublic(db,"local-new-mod","new-mod-article")).title,"Local test");
 assert.equal((await wikiGet(db,modId)).project,"local-new-mod");
 console.log("Real local D1 media upload, privacy, assignment, wiki publication and revision workflow passed.");
}finally{await dispose();}
