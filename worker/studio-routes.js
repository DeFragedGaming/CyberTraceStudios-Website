import { BlogError, requireDatabase, pageNumber } from "./blog-store.js";
import { csrfFor, readBlogForm } from "./blog-csrf.js";
import { mediaList, mediaAudit, artworkList, imageRecord, saveMedia, mediaFields, wikiFields, wikiData, wikiGet, wikiList, wikiPublic, wikiSave, wikiStatus, wikiHistory, wikiRecent, blankPage, formPage } from "./studio-store.js";
import { renderMedia, renderWikiList, renderWikiEditor, renderWikiHistory, renderWikiPublicList, renderWikiPublicArticle, renderStudioError, renderModManager, renderModEditor } from "./studio-view.js";
import { catalogList, blankMod, saveCatalog, catalogFields, projectRecord, projectPath } from "./wiki-catalog.js";
const adminCsp="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'self'";
const publicCsp="default-src 'none'; style-src 'self'; img-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'self'";
const adminHtml=(reply,html,status=200)=>reply(html,status,"text/html",{"Content-Security-Policy":adminCsp,"Referrer-Policy":"same-origin"});
const publicHtml=(reply,html)=>reply(html,200,"text/html",{"Content-Security-Policy":publicCsp,"X-Robots-Tag":"index, follow","Referrer-Policy":"same-origin"});
const redirect=(reply,path)=>reply("",303,"text/plain",{Location:path});
const errorOf=e=>e instanceof BlogError?e:new BlogError("Content storage unavailable. Confirm the studio content and wiki catalog database migrations.",503);
const notices={upload:"Image uploaded privately.",assign:"Project artwork updated.",clear:"Artwork slot cleared.",public:"Image is now public.",private:"Image is now private.",delete:"Private image deleted."};
function imageResponse(row,reply){
 if(!row)return reply("Image not found",404);
 const bytes=Uint8Array.from(atob(row.encoded),x=>x.charCodeAt(0));
 if(bytes.length!==row.bytes)return reply("Image unavailable",503);
 return reply(bytes,200,"application/octet-stream",{"Content-Type":row.mime,"Content-Disposition":"inline","Content-Length":String(bytes.length)});
}
export async function studioAdmin(request,env,identity,url,reply){
 const p=url.pathname, media=p==="/admin/media"||p.startsWith("/admin/media/");
 let csrf, fields, existing, catalog;
 const mods=p==="/admin/wiki/mods"||p.startsWith("/admin/wiki/mods/");
 try{
  if(!["GET","HEAD","POST"].includes(request.method))return reply("Method not allowed",405,"text/plain",{Allow:"GET, HEAD, POST"});
  const db=requireDatabase(env);
  csrf=await csrfFor(request);
  if(!media)catalog=await catalogList(db);
  if(request.method==="POST"){
   if(media){
    if(p!=="/admin/media/save")return reply("Method not allowed",405);
    fields=await readBlogForm(request,mediaFields,5*1024*1024);
    await saveMedia(db,fields,identity);
    return redirect(reply,"/admin/media?notice="+encodeURIComponent(fields.intent));
   }
   if(mods){
    if(p!=="/admin/wiki/mods/save")return reply("Method not allowed",405);
    fields=await readBlogForm(request,catalogFields);
    await saveCatalog(db,fields,identity);
    return redirect(reply,"/admin/wiki/mods?saved=1");
   }
   if(!["/admin/wiki/save","/admin/wiki/status"].includes(p))return reply("Method not allowed",405);
   fields=await readBlogForm(request,wikiFields);
   if(p==="/admin/wiki/status"){const id=await wikiStatus(db,fields,identity);return redirect(reply,"/admin/wiki/edit/"+id+"?saved=1");}
   existing=fields.id?await wikiGet(db,fields.id):null;
   if(fields.intent==="preview"){
    if(existing?.status==="trash")throw new BlogError("Restore the article before editing.",409);
    const data=wikiData(fields,false,catalog);
    const post={...(existing||blankPage()),...data};
    return adminHtml(reply,renderWikiEditor(post,await mediaList(db),csrf,{preview:post,catalog}));
   }
   const id=await wikiSave(db,fields,identity);
   return redirect(reply,"/admin/wiki/edit/"+id+"?saved=1");
  }
  if(media){
   if(p.startsWith("/admin/media/image/"))return imageResponse(await imageRecord(db,p.slice(19)),reply);
   if(p==="/admin/media"||p==="/admin/media/"){
    const n=url.searchParams.get("notice");
    return adminHtml(reply,renderMedia(await mediaList(db),await artworkList(db),await mediaAudit(db),csrf,Object.hasOwn(notices,n)?notices[n]:""));
   }
   return reply("Admin page not found",404);
  }
  if(p==="/admin/wiki/mods"||p==="/admin/wiki/mods/")return adminHtml(reply,renderModManager(catalog,url.searchParams.has("saved")?"Mod or section saved.":""));
  if(p==="/admin/wiki/mods/new"){
   const parent=url.searchParams.get("parent")||"";
   if(parent&&(!projectRecord(catalog,parent)||projectRecord(catalog,parent).parent_slug))throw new BlogError("Parent mod not found.",404);
   return adminHtml(reply,renderModEditor(blankMod(parent),catalog,await mediaList(db),csrf));
  }
  if(p.startsWith("/admin/wiki/mods/edit/")){
   const mod=projectRecord(catalog,p.slice("/admin/wiki/mods/edit/".length));
   if(!mod)throw new BlogError("Mod or section not found.",404);
   return adminHtml(reply,renderModEditor(mod,catalog,await mediaList(db),csrf,{existing:true}));
  }
  if(p==="/admin/wiki"||p==="/admin/wiki/")return adminHtml(reply,renderWikiList(await wikiList(db,{admin:true,catalog,status:url.searchParams.get("status")||"all",project:url.searchParams.get("project")||"",kind:url.searchParams.get("kind")||"",q:url.searchParams.get("q")||"",page:pageNumber(url.searchParams.get("page"))}),await wikiRecent(db)));
  if(p==="/admin/wiki/new"){
   const selected=projectRecord(catalog,url.searchParams.get("project")||"ex-materia")||catalog[0];
   const page={...blankPage(),project:selected?.slug||"",version:selected?.version||"",minecraft:selected?.minecraft||"",loader:selected?.loader||""};
   return adminHtml(reply,renderWikiEditor(page,await mediaList(db),csrf,{catalog}));
  }
  if(p.startsWith("/admin/wiki/edit/"))return adminHtml(reply,renderWikiEditor(await wikiGet(db,p.slice(17)),await mediaList(db),csrf,{message:url.searchParams.has("saved")?"Article saved.":"",catalog}));
  if(p.startsWith("/admin/wiki/history/")){const id=p.slice(20);return adminHtml(reply,renderWikiHistory(await wikiGet(db,id),await wikiHistory(db,id),csrf));}
  return reply("Admin page not found",404);
 }catch(raw){
  const error=errorOf(raw);
  if(media&&csrf&&error.status<500){try{const db=requireDatabase(env);return adminHtml(reply,renderMedia(await mediaList(db),await artworkList(db),await mediaAudit(db),csrf,error.message,true),error.status);}catch{}}
  if(p==="/admin/wiki/mods/save"&&fields&&csrf&&catalog&&error.status<500){
   try{
    const old=fields.id?projectRecord(catalog,fields.id):null;
    if(!fields.id||old){
     const input={...blankMod(),...Object.fromEntries(["name","slug","description","parent_slug","status","version","minecraft","loader","media_id"].map(k=>[k,fields[k]||""]))};
     if(old){input.slug=old.slug;input.parent_slug=old.parent_slug;input.revision=old.revision;}
     return adminHtml(reply,renderModEditor(input,catalog,await mediaList(requireDatabase(env)),csrf,{error:error.message,existing:!!old}),error.status);
    }
   }catch{}
  }
  if(p==="/admin/wiki/save"&&fields&&csrf&&error.status<500&&(!fields.id||existing)){try{return adminHtml(reply,renderWikiEditor(formPage(fields,existing),await mediaList(requireDatabase(env)),csrf,{error:error.message,catalog}),error.status);}catch{}}
  return adminHtml(reply,renderStudioError(media?"Media request unsuccessful":mods?"Mod request unsuccessful":"Wiki request unsuccessful",error.message,media?"media":mods?"mods":"wiki"),error.status);
 }
}
export async function studioPublic(request,env,url,reply,json){
 if(!["GET","HEAD"].includes(request.method))return reply("Method not allowed",405,"text/plain",{Allow:"GET, HEAD"});
 const p=url.pathname;
 try{
  const db=requireDatabase(env);
  if(p==="/api/artwork"){
   const result={};for(const row of await artworkList(db,true)){result[row.project]??={};result[row.project][row.slot]="/media/"+row.media_id;}
   return json({artwork:result});
  }
  if(p.startsWith("/media/"))return imageResponse(await imageRecord(db,p.slice(7),true),reply);
  const parts=p.split("/").filter(Boolean);
  if(parts.length>5||parts[0]!=="wiki")return reply("Article not found",404);
  const catalog=await catalogList(db,true);
  let project="",slug="";
  if(parts.length>1){
   const root=projectRecord(catalog,parts[1]);
   if(!root)return reply("Mod or section not found",404);
   if(parts.length>=4){
    const child=projectRecord(catalog,parts[3]);
    if(parts[2]!=="sections"||root.parent_slug||!child||child.parent_slug!==root.slug)return reply("Section not found",404);
    project=child.slug;slug=parts[4]||"";
   }else{
    project=root.slug;slug=parts[2]||"";
    if(root.parent_slug)return redirect(reply,projectPath(catalog,project)+(slug?"/"+slug:"")+url.search);
   }
  }
  if(slug){
   const article=await wikiPublic(db,project,slug);
   return article?publicHtml(reply,renderWikiPublicArticle(article,catalog)):reply("Article not found",404);
  }
  const data=await wikiList(db,{catalog,project,kind:url.searchParams.get("kind")||"",q:url.searchParams.get("q")||"",page:pageNumber(url.searchParams.get("page"))});
  return publicHtml(reply,renderWikiPublicList(data));
 }catch(raw){
  const error=errorOf(raw);return p==="/api/artwork"?json({artwork:{}},error.status):reply(error.status>=500?"Content temporarily unavailable":error.message,error.status);
 }
}
