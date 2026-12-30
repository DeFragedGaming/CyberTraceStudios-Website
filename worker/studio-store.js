import { BlogError, createSlug, idPattern, slugPattern, parseRevision } from "./blog-store.js";

import { catalogList, projectRecord, publicProjectKeys } from "./wiki-catalog.js";
export const artworkProjects = {"industrial-frontier":"Industrial Frontier","age-of-wilderness":"Age of Wilderness","the-unwritten-oath":"The Unwritten Oath","precision-boundaries":"Precision Boundaries","farming-mastery-survival":"Farming Mastery / Survival","cybertrace-core":"CyberTrace Core"};
export const kinds=["Overview","Getting started","Block","Item","Machine","Recipe","Progression","Guide","Troubleshooting"];
export const modes=["normal","expert","kappa"];
export const wikiFields=["csrf","id","revision","intent","project","slug","title","kind","summary","body","version","minecraft","loader","media_id","drops","history_revision",...modes.flatMap(m=>[m+"_output",...Array.from({length:9},(_,i)=>m+"_"+i)])];
export const mediaFields=["csrf","id","intent","title","encoded","project","slot"];
const now=()=>new Date().toISOString();
const rows=r=>r.results||[];
const validId=id=>typeof id==="string"&&idPattern.test(id);
function limit(v,n,name,required=false){
  const s=String(v??"").trim();
  if(s.length>n||(required&&!s)||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(s))throw new BlogError(name+" is invalid or too long.");
  return s;
}
function choose(v,opts,name){if(!opts.includes(v))throw new BlogError("Invalid "+name+".");return v;}
function changes(r){if(!(r.meta?.changes>0))throw new BlogError("This record changed. Reload and try again.",409);}
export async function mediaList(db){return rows(await db.prepare("SELECT id,title,mime,bytes,status,created_at,updated_at FROM studio_media ORDER BY created_at DESC LIMIT 100").all());}
export async function mediaAudit(db){return rows(await db.prepare("SELECT media_id,action,actor,occurred_at FROM media_audit ORDER BY id DESC LIMIT 25").all());}
export async function artworkList(db,publicOnly=false){
  return rows(await db.prepare("SELECT a.project,a.slot,a.media_id,m.title FROM artwork_slots a JOIN studio_media m ON m.id=a.media_id"+(publicOnly?" WHERE m.status='public'":"")).all());
}
export async function imageRecord(db,id,publicOnly=false){
  if(!validId(id))return null;
  return db.prepare("SELECT id,mime,encoded,bytes,status FROM studio_media WHERE id=?"+(publicOnly?" AND status='public'":"")).bind(id).first();
}
function decodeImage(value){
  if(typeof value!=="string"||value.length<16||value.length>1398104||value.length%4!==0||!/^[A-Za-z0-9+/]+={0,2}$/.test(value))throw new BlogError("Select a valid image of 1 MiB or less.");
  let data;try{data=Uint8Array.from(atob(value),c=>c.charCodeAt(0));}catch{throw new BlogError("Invalid image encoding.");}
  if(data.length>1048576||data.length<16)throw new BlogError("Image size exceeds the 1 MiB limit.");
  const head=(...a)=>a.every((v,i)=>data[i]===v);
  let mime="";
  if(head(137,80,78,71,13,10,26,10)&&data.length>=33&&data[12]===73&&data[13]===72&&data[14]===68&&data[15]===82)mime="image/png";
  else if(head(255,216,255)&&data.at(-2)===255&&data.at(-1)===217)mime="image/jpeg";
  else if(head(82,73,70,70)&&data[8]===87&&data[9]===69&&data[10]===66&&data[11]===80)mime="image/webp";
  if(!mime)throw new BlogError("Only PNG, JPEG and WebP images are accepted.");
  return {mime,bytes:data.length};
}
export async function saveMedia(db,f,identity){
  const timestamp=now();
  if(f.intent==="upload"){
    const title=limit(f.title,100,"Image title",true), data=decodeImage(f.encoded), id=crypto.randomUUID();
    try{await db.prepare("INSERT INTO studio_media(id,title,mime,encoded,bytes,status,created_at,updated_at,updated_by) VALUES(?,?,?,?,?,'private',?,?,?)").bind(id,title,data.mime,f.encoded,data.bytes,timestamp,timestamp,identity.email).run();}
    catch(e){if(String(e).includes("media_quota_exceeded"))throw new BlogError("Media quota reached (100 images or 48 MiB). Delete unused private images.",409);throw e;}
    return "Image uploaded privately.";
  }
  if(f.intent==="assign"||f.intent==="clear"){
    const project=choose(f.project,Object.keys(artworkProjects),"project"),slot=choose(f.slot,["cover","banner","screenshot"],"slot");
    if(f.intent==="clear"){await db.prepare("DELETE FROM artwork_slots WHERE project=? AND slot=?").bind(project,slot).run();return "Artwork slot cleared.";}
    if(!validId(f.id))throw new BlogError("Select a public image.");
    const found=await db.prepare("SELECT id FROM studio_media WHERE id=? AND status='public'").bind(f.id).first();
    if(!found)throw new BlogError("Publish the image before assigning it.");
    await db.prepare("INSERT INTO artwork_slots(project,slot,media_id) SELECT ?,?,id FROM studio_media WHERE id=? AND status='public' ON CONFLICT(project,slot) DO UPDATE SET media_id=excluded.media_id").bind(project,slot,f.id).run();
    return "Project artwork updated.";
  }
  if(!validId(f.id))throw new BlogError("Image not found.",404);
  if(f.intent==="public"||f.intent==="private"){
    changes(await db.prepare("UPDATE studio_media SET status=?,updated_at=?,updated_by=? WHERE id=? AND status!=?").bind(f.intent,timestamp,identity.email,f.id,f.intent).run());
    return f.intent==="public"?"Image is now public.":"Image is now private.";
  }
  if(f.intent==="delete"){
    changes(await db.prepare("DELETE FROM studio_media WHERE id=? AND status='private' AND NOT EXISTS(SELECT 1 FROM artwork_slots WHERE media_id=?) AND NOT EXISTS(SELECT 1 FROM wiki_pages WHERE media_id=?) AND NOT EXISTS(SELECT 1 FROM wiki_projects WHERE media_id=?)").bind(f.id,f.id,f.id,f.id).run());
    return "Private image deleted.";
  }
  throw new BlogError("Invalid media action.");
}
export function wikiData(f,publishing=false,catalog=[]){
  const project=choose(f.project,catalog.map(p=>p.slug),"wiki project");
  const title=limit(f.title,120,"Title",true);
  const slug=limit(f.slug,80,"Slug")||createSlug(title);
  if(!slug||!slugPattern.test(slug))throw new BlogError("Use a lowercase URL slug with letters, numbers and hyphens.");
  const kind=choose(f.kind,kinds,"article type"),summary=limit(f.summary,280,"Summary",publishing),body=limit(f.body,30000,"Article",publishing);
  const version=limit(f.version,48,"Mod version"),minecraft=limit(f.minecraft,48,"Minecraft version"),loader=limit(f.loader,48,"Loader"),media_id=limit(f.media_id,36,"Image");
  if(media_id&&!validId(media_id))throw new BlogError("Choose a valid media image.");
  const recipes={};
  for(const m of modes){
    const output=limit(f[m+"_output"],80,"Recipe output"), slots=Array.from({length:9},(_,i)=>limit(f[m+"_"+i],48,"Ingredient"));
    if(output||slots.some(Boolean)){if(!output||!slots.some(Boolean))throw new BlogError("Every recipe needs an output and at least one ingredient.");recipes[m]={output,slots};}
  }
  const dropText=limit(f.drops,5000,"Drop table");
  const drops=dropText?dropText.split(/\r?\n/).filter(s=>s.trim()).map(line=>{
    const p=line.split("|").map(x=>x.trim());
    if(p.length!==3||!p[0]||!p[1]||!p[2]||p.some(x=>x.length>80))throw new BlogError("Drop rows must use Item | Amount | Chance.");
    return p;
  }):[];
  if(drops.length>50)throw new BlogError("Use at most 50 drop rows.");
  return {project,slug,title,kind,summary,body,version,minecraft,loader,media_id,recipes:JSON.stringify(recipes),drops:JSON.stringify(drops)};
}
export function blankPage(){return {project:"ex-materia",slug:"",title:"",kind:"Guide",summary:"",body:"",version:"",minecraft:"",loader:"",media_id:"",recipes:"{}",drops:"[]",status:"draft"};}
export function formPage(f,old){
  const recipes={};for(const m of modes)recipes[m]={output:f[m+"_output"]||"",slots:Array.from({length:9},(_,i)=>f[m+"_"+i]||"")};
  return {...(old||blankPage()),...Object.fromEntries(["project","slug","title","kind","summary","body","version","minecraft","loader","media_id"].map(k=>[k,f[k]||""])),recipes:JSON.stringify(recipes),drops:JSON.stringify(String(f.drops||"").split(/\r?\n/).filter(Boolean).map(x=>x.split("|").map(v=>v.trim())))};
}
const columns="id,project,slug,title,kind,summary,body,version,minecraft,loader,media_id,recipes,drops,status,revision,updated_at,published_at";
const summaryCols="project,slug,title,kind,summary,version,updated_at";
export async function wikiGet(db,id){
  if(!validId(id))throw new BlogError("Article not found.",404);
  const p=await db.prepare("SELECT "+columns+" FROM wiki_pages WHERE id=?").bind(id).first();if(!p)throw new BlogError("Article not found.",404);return p;
}
export async function wikiPublic(db,project,slug){
  if(!slugPattern.test(project)||project.length>80||!slugPattern.test(slug)||slug.length>80)return null;
  return db.prepare("SELECT "+summaryCols+",body,minecraft,loader,media_id,recipes,drops,published_at FROM wiki_pages WHERE project=? AND slug=? AND status='published' AND project IN ("+publicProjectKeys+")").bind(project,slug).first();
}
export async function wikiList(db,{project="",kind="",q="",status="published",admin=false,page=1,catalog}={}){
  catalog??=await catalogList(db,!admin);
  if(project&&!projectRecord(catalog,project))throw new BlogError("Unknown wiki project.",404);
  if(kind&&!kinds.includes(kind))throw new BlogError("Unknown article type.");
  q=limit(q,80,"Search");
  if(admin&&!["all","draft","published","trash"].includes(status))throw new BlogError("Invalid filter.");
  const conditions=[admin&&status==="all"?"status!='trash'":"status=?"];
  const args=admin&&status==="all"?[]:[admin?status:"published"];
  if(!admin)conditions.push("project IN ("+publicProjectKeys+")");
  if(project){const keys=[project,...catalog.filter(p=>p.parent_slug===project).map(p=>p.slug)];conditions.push("project IN ("+keys.map(()=>"?").join(",")+")");args.push(...keys);}
  if(kind){conditions.push("kind=?");args.push(kind);}
  if(q){conditions.push("(instr(lower(title),lower(?))>0 OR instr(lower(summary),lower(?))>0)");args.push(q,q);}
  args.push(25,(page-1)*24);
  const result=rows(await db.prepare("SELECT "+(admin?"id,status,revision,":"")+summaryCols+" FROM wiki_pages WHERE "+conditions.join(" AND ")+" ORDER BY "+(admin?"updated_at DESC":"title COLLATE NOCASE")+" LIMIT ? OFFSET ?").bind(...args).all());
  return {pages:result.slice(0,24),hasMore:result.length>24,page,project,kind,q,status,catalog};
}
export async function wikiHistory(db,id,limit=30){await wikiGet(db,id);return rows(await db.prepare("SELECT revision,action,actor,occurred_at FROM wiki_revisions WHERE page_id=? ORDER BY revision DESC LIMIT ?").bind(id,limit).all());}
export async function wikiRecent(db){return rows(await db.prepare("SELECT page_id,revision,action,actor,occurred_at FROM wiki_revisions ORDER BY occurred_at DESC,revision DESC LIMIT 25").all());}
export async function wikiSave(db,f,identity){
  const old=f.id?await wikiGet(db,f.id):null;
  const intent=choose(f.intent,["draft","publish","update"],"save action");
  if(old?.status==="trash"||old?.status==="published"&&intent!=="update"||intent==="update"&&old?.status!=="published")throw new BlogError("That save action is not available.",409);
  const d=wikiData(f,intent!=="draft",await catalogList(db)),id=old?.id||crypto.randomUUID(),timestamp=now(),status=intent==="draft"?"draft":"published",pub=old?.published_at||(status==="published"?timestamp:null);
  if(old?.published_at&&(d.project!==old.project||d.slug!==old.slug))throw new BlogError("The project and URL are locked after first publication.");
  if(d.media_id&&!await db.prepare("SELECT id FROM studio_media WHERE id=? AND status='public'").bind(d.media_id).first())throw new BlogError("Choose a public image or remove the selection.");
  const values=[d.project,d.slug,d.title,d.kind,d.summary,d.body,d.version,d.minecraft,d.loader,d.media_id,d.recipes,d.drops];
  const action=intent==="publish"?"published":intent==="update"?"updated-published":old?"updated-draft":"created-draft";
  try{
    if(old)changes(await db.prepare("UPDATE wiki_pages SET project=?,slug=?,title=?,kind=?,summary=?,body=?,version=?,minecraft=?,loader=?,media_id=?,recipes=?,drops=?,status=?,published_at=?,revision=revision+1,updated_at=?,actor=?,action=? WHERE id=? AND revision=? AND status=?").bind(...values,status,pub,timestamp,identity.email,action,id,parseRevision(f.revision),old.status).run());
    else changes(await db.prepare("INSERT INTO wiki_pages(id,project,slug,title,kind,summary,body,version,minecraft,loader,media_id,recipes,drops,status,published_at,revision,created_at,updated_at,actor,action) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1,?,?,?,?)").bind(id,...values,status,pub,timestamp,timestamp,identity.email,action).run());
  }catch(e){if(/UNIQUE constraint|SQLITE_CONSTRAINT_UNIQUE/i.test(String(e)))throw new BlogError("An article already uses that project and slug.",409);throw e;}
  return id;
}
export async function wikiStatus(db,f,identity){
  const old=await wikiGet(db,f.id),rev=parseRevision(f.revision),timestamp=now();
  if(f.intent==="restore-revision"){
    if(old.status!=="draft")throw new BlogError("Unpublish or restore from trash before restoring a revision.",409);
    const row=await db.prepare("SELECT snapshot FROM wiki_revisions WHERE page_id=? AND revision=?").bind(old.id,parseRevision(f.history_revision)).first();
    if(!row)throw new BlogError("Revision not found.",404);
    const d=JSON.parse(row.snapshot);
    const image=d.media_id&&await db.prepare("SELECT id FROM studio_media WHERE id=? AND status='public'").bind(d.media_id).first()?d.media_id:"";
    changes(await db.prepare("UPDATE wiki_pages SET title=?,kind=?,summary=?,body=?,version=?,minecraft=?,loader=?,media_id=?,recipes=?,drops=?,revision=revision+1,updated_at=?,actor=?,action='restored-revision' WHERE id=? AND revision=? AND status='draft'").bind(d.title,d.kind,d.summary,d.body,d.version,d.minecraft,d.loader,image,d.recipes,d.drops,timestamp,identity.email,old.id,rev).run());return old.id;
  }
  const targets={unpublish:["published","draft"],trash:["active","trash"],restore:["trash","draft"]};
  const target=Object.hasOwn(targets,f.intent)?targets[f.intent]:null;
  if(!target||(target[0]==="active"?old.status==="trash":old.status!==target[0]))throw new BlogError("That status change is not available.",409);
  changes(await db.prepare("UPDATE wiki_pages SET status=?,revision=revision+1,updated_at=?,actor=?,action=? WHERE id=? AND revision=? AND status=?").bind(target[1],timestamp,identity.email,f.intent,old.id,rev,old.status).run());
  return old.id;
}
