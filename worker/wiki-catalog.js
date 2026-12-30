import { BlogError, createSlug, slugPattern, idPattern, parseRevision } from "./blog-store.js";

export const catalogFields=["csrf","intent","name","slug","id","description","parent_slug","status","version","minecraft","loader","media_id","revision"];
export const publicProjectCondition="p.status='public' AND (p.parent_slug IS NULL OR EXISTS (SELECT 1 FROM wiki_projects parent WHERE parent.slug=p.parent_slug AND parent.status='public'))";
export const publicProjectKeys="SELECT p.slug FROM wiki_projects p WHERE "+publicProjectCondition;
const bounded=(value,max,label,required=false)=>{
 const s=String(value??"").trim();
 if(s.length>max||required&&!s||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(s))throw new BlogError(label+" is invalid or too long.");
 return s;
};
export const validProjectSlug=s=>typeof s==="string"&&s.length<=80&&slugPattern.test(s);
export function projectRecord(catalog,slug){return catalog.find(p=>p.slug===slug);}
export function projectLabel(catalog,slug){
 const p=projectRecord(catalog,slug);
 if(!p)return slug||"Unknown mod";
 return p.parent_slug?(projectRecord(catalog,p.parent_slug)?.name||p.parent_slug)+" / "+p.name:p.name;
}
export function projectPath(catalog,slug){
 const p=projectRecord(catalog,slug);
 if(!p)return "/wiki";
 return p.parent_slug?"/wiki/"+p.parent_slug+"/sections/"+p.slug:"/wiki/"+p.slug;
}
export function projectTree(catalog){
 return catalog.filter(p=>!p.parent_slug).map(p=>({project:p,children:catalog.filter(child=>child.parent_slug===p.slug)}));
}
export function projectOptions(catalog){
 return Object.fromEntries(projectTree(catalog).flatMap(({project,children})=>[[project.slug,project.name],...children.map(p=>[p.slug,project.name+" / "+p.name])]));
}
export async function catalogList(db,publicOnly=false){
 const result=await db.prepare("SELECT p.slug,p.name,p.description,p.parent_slug,p.status,p.version,p.minecraft,p.loader,"+(publicOnly?"CASE WHEN EXISTS (SELECT 1 FROM studio_media m WHERE m.id=p.media_id AND m.status='public') THEN p.media_id ELSE '' END AS media_id":"p.media_id")+",p.revision,p.updated_at,(SELECT COUNT(*) FROM wiki_pages a WHERE a.project=p.slug"+(publicOnly?" AND a.status='published'":"")+") AS article_count FROM wiki_projects p"+(publicOnly?" WHERE "+publicProjectCondition:"")+" ORDER BY p.name COLLATE NOCASE,p.slug").all();
 return result.results||[];
}
export function blankMod(parent=""){return {name:"",slug:"",description:"",parent_slug:parent,status:"draft",version:"",minecraft:"",loader:"",media_id:"",revision:0};}
export async function saveCatalog(db,f,identity){
 const catalog=await catalogList(db);
 const old=f.id?projectRecord(catalog,f.id):null;
 if(f.id&&!old)throw new BlogError("Mod or section not found.",404);
 if(f.intent!=="save")throw new BlogError("Invalid mod action.");
 const name=bounded(f.name,100,"Mod or section name",true);
 const slug=bounded(f.slug,80,"URL slug")||createSlug(name);
 if(!validProjectSlug(slug))throw new BlogError("Use a lowercase URL slug with letters, numbers and hyphens.");
 const parent=bounded(f.parent_slug,80,"Parent mod");
 if(old&&(slug!==old.slug||parent!==(old.parent_slug||"")))throw new BlogError("The URL and parent are locked after creation.");
 const parentRecord=projectRecord(catalog,parent);
 if(parent&&(!parentRecord||parentRecord.parent_slug||parent===slug))throw new BlogError("Select an existing top-level mod as the parent.");
 if(!old&&projectRecord(catalog,slug))throw new BlogError("That URL slug is already in use.",409);
 if(!["draft","public"].includes(f.status))throw new BlogError("Invalid visibility.");
 const description=bounded(f.description,400,"Description"),version=bounded(f.version,48,"Mod version"),minecraft=bounded(f.minecraft,48,"Minecraft version"),loader=bounded(f.loader,48,"Loader"),media=bounded(f.media_id,36,"Cover image");
 if(media&&(!idPattern.test(media)||!await db.prepare("SELECT id FROM studio_media WHERE id=? AND status='public'").bind(media).first()))throw new BlogError("Choose a public image or remove the selection.");
 const time=new Date().toISOString();
 try{
  if(old){
   const result=await db.prepare("UPDATE wiki_projects SET name=?,description=?,status=?,version=?,minecraft=?,loader=?,media_id=?,revision=revision+1,updated_at=?,actor=? WHERE slug=? AND revision=?").bind(name,description,f.status,version,minecraft,loader,media,time,identity.email,old.slug,parseRevision(f.revision)).run();
   if(!(result.meta?.changes>0))throw new BlogError("This mod changed. Reload and try again.",409);
  }else{
   await db.prepare("INSERT INTO wiki_projects(slug,name,description,parent_slug,status,version,minecraft,loader,media_id,updated_at,actor) VALUES(?,?,?,?,?,?,?,?,?,?,?)").bind(slug,name,description,parent||null,f.status,version,minecraft,loader,media,time,identity.email).run();
  }
 }catch(e){if(/UNIQUE constraint|SQLITE_CONSTRAINT_UNIQUE/i.test(String(e)))throw new BlogError("That URL slug is already in use.",409);throw e;}
 return slug;
}
