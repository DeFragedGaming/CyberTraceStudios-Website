import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { generateKeyPair, exportJWK, SignJWT } from "jose";
import { createAuthenticator } from "../worker/auth.js";
import { createWorker } from "../worker/index.js";
import { csrfFor } from "../worker/blog-csrf.js";

const host = "https://cybertracestudios.com";
const cfg = { ACCESS_TEAM_DOMAIN:"https://example-team.cloudflareaccess.com", ACCESS_ADMIN_AUD:"a".repeat(64), ACCESS_API_AUD:"b".repeat(64), ADMIN_EMAIL:"owner@example.com" };
const {publicKey,privateKey} = await generateKeyPair("RS256");
const jwk = {...await exportJWK(publicKey),kid:"blog-test",alg:"RS256",use:"sig"};
const sign = (aud,email=cfg.ADMIN_EMAIL) => new SignJWT({aud:[aud],iss:cfg.ACCESS_TEAM_DOMAIN,email,sub:"subject",type:"app"}).setIssuedAt().setExpirationTime("1h").setProtectedHeader({alg:"RS256",kid:"blog-test"}).sign(privateKey);
const token = await sign(cfg.ACCESS_ADMIN_AUD);
const apiToken = await sign(cfg.ACCESS_API_AUD);
const worker = createWorker({authenticate:createAuthenticator({fetchKeys:async()=>Response.json({keys:[jwk]})})});
const csrf = await csrfFor(new Request(host,{headers:{"Cf-Access-Jwt-Assertion":token}}));
const migration = readFileSync(new URL("../migrations/0001_blog.sql",import.meta.url),"utf8");
const values = {title:"Progress report",slug:"progress-report",excerpt:"A development update.",body:"## Development\n\n**Hello**",category:"Development",tags:"game-dev, update"};
function fixture(t) {
  const db = new DatabaseSync(":memory:");
  db.exec(migration);
  t.after(()=>db.close());
  const prepare = (sql,args=[]) => ({
    bind:(...params)=>prepare(sql,params),
    first:async()=>db.prepare(sql).get(...args)??null,
    all:async()=>({results:db.prepare(sql).all(...args)}),
    run:async()=>({meta:{changes:Number(db.prepare(sql).run(...args).changes)}})
  });
  const env={...cfg,BLOG_DB:{prepare},ASSETS:{fetch:async()=>new Response("legacy public page")}};
  const req = (path,opts={}) => {
    const headers = new Headers(opts.headers);
    if (opts.token !== null && (opts.token || path.startsWith("/admin"))) headers.set("Cf-Access-Jwt-Assertion",opts.token||token);
    return worker.fetch(new Request((opts.host||host)+path,{method:opts.method||"GET",headers,body:opts.body}),opts.env||env);
  };
  const form = (fields,opts={}) => req(opts.path||"/admin/blog/save",{...opts,method:"POST",headers:{"Origin":host,"Sec-Fetch-Site":"same-origin","Content-Type":"application/x-www-form-urlencoded",...opts.headers},body:opts.body??new URLSearchParams({csrf,...fields}).toString()});
  const count = table => db.prepare("SELECT COUNT(*) AS n FROM "+table).get().n;
  const row = () => db.prepare("SELECT * FROM blog_posts LIMIT 1").get();
  const create = async(fields={}) => {
    const r=await form({...values,intent:"draft",...fields});
    assert.equal(r.status,303,await r.clone().text());
    return row();
  };
  return {db,env,req,form,count,row,create};
}

test("signed administrator sees editor, external formatting script and session CSRF",async t=>{
  const {req}=fixture(t);
  for (const path of ["/admin/blog","/admin/blog/new","/admin/blog/audit"]) assert.equal((await req(path)).status,200);
  const response=await req("/admin/blog/new");
  const html=await response.text();
  assert.match(html,/name="csrf" value="[a-f0-9]{64}"/);
  assert.ok(html.includes(csrf));
  assert.match(html,/\/assets\/blog-editor\.js/);
  assert.match(html,/Save draft/);
  assert.match(response.headers.get("Content-Security-Policy"),/form-action 'self'/);
  assert.match(response.headers.get("Cache-Control"),/no-store/);
  assert.equal(response.headers.get("Referrer-Policy"),"same-origin");
});

test("draft and private preview never appear in public API or article routes",async t=>{
  const {req,form,create,count,row}=fixture(t);
  const response=await form({...values,intent:"preview"});
  assert.equal(response.status,200);
  assert.match(await response.text(),/<strong>Hello<\/strong>/);
  assert.equal(count("blog_posts"),0);
  assert.equal(count("blog_audit"),0);
  const draft=await create();
  assert.equal(draft.status,"draft");
  assert.equal(draft.published_at,null);
  assert.equal(count("blog_audit"),1);
  const preview=await form({...values,id:draft.id,revision:1,body:"not saved",intent:"preview"});
  assert.equal(preview.status,200);
  assert.equal(row().body,values.body);
  assert.deepEqual((await (await req("/api/blog")).json()).posts,[]);
  assert.equal((await req("/blog/progress-report")).status,404);
});

test("publish, update, unpublish, trash and restore with atomic audit trail",async t=>{
  const {req,form,create,db,row}=fixture(t);
  const draft=await create();
  let r=await form({...values,id:draft.id,revision:1,intent:"publish"});
  assert.equal(r.status,303,await r.clone().text());
  const published=row();
  assert.equal(published.status,"published");
  assert.equal(published.revision,2);
  assert.ok(published.published_at);
  const publicList=await (await req("/api/blog?category=Development")).json();
  assert.deepEqual(Object.keys(publicList.posts[0]).sort(),["category","excerpt","publishedAt","slug","tags","title"].sort());
  assert.equal(publicList.posts[0].title,values.title);
  assert.equal((await (await req("/api/blog?category=Community")).json()).posts.length,0);
  r=await req("/blog/progress-report");
  assert.equal(r.status,200);
  const html=await r.text();
  assert.match(html,/<strong>Hello<\/strong>/);
  assert.match(html,/rel="canonical" href="https:\/\/cybertracestudios\.com\/blog\/progress-report"/);
  assert.doesNotMatch(html,/owner@example\.com/);
  assert.equal(r.headers.get("X-Robots-Tag"),"index, follow");
  r=await form({...values,id:draft.id,revision:2,intent:"update",title:"Updated report"});
  assert.equal(r.status,303);
  assert.equal(row().published_at,published.published_at);
  assert.equal(row().revision,3);
  assert.equal((await form({...values,id:draft.id,revision:2,intent:"update"})).status,409);
  assert.equal((await form({...values,id:draft.id,revision:3,intent:"update",slug:"new-slug"})).status,400);
  assert.equal((await form({id:draft.id,revision:3,intent:"unpublish"},{path:"/admin/blog/status"})).status,303);
  assert.equal((await req("/blog/progress-report")).status,404);
  assert.equal((await form({id:draft.id,revision:4,intent:"trash"},{path:"/admin/blog/status"})).status,303);
  assert.equal((await req("/blog/progress-report")).status,404);
  assert.equal((await form({...values,id:draft.id,revision:5,intent:"publish"})).status,409);
  assert.equal((await form({id:draft.id,revision:5,intent:"restore"},{path:"/admin/blog/status"})).status,303);
  assert.equal(row().status,"draft");
  assert.equal((await req("/blog/progress-report")).status,404);
  assert.deepEqual(db.prepare("SELECT action FROM blog_audit ORDER BY id").all().map(r=>r.action),["created-draft","published","updated-published","unpublished","trashed","restored-draft"]);
});

test("anonymous users, wrong audience and alternate hostname cannot access or write",async t=>{
  const {req,form,count}=fixture(t);
  for(const path of ["/admin/blog","/admin/blog/new","/admin/blog/audit"]) {
    assert.equal((await req(path,{token:null})).status,403);
    assert.equal((await req(path,{token:apiToken})).status,403);
  }
  assert.equal((await form({...values,intent:"publish"},{token:null})).status,403);
  assert.equal((await form({...values,intent:"publish"},{token:apiToken})).status,403);
  assert.equal((await form({...values,intent:"publish"},{host:"https://www.cybertracestudios.com"})).status,403);
  assert.equal(count("blog_posts"),0);
});

test("writes require same-origin, signed session CSRF and supported encoding",async t=>{
  const {form,count}=fixture(t);
  const fields={...values,intent:"publish"};
  assert.equal((await form(fields,{headers:{Origin:"https://evil.example"}})).status,403);
  assert.equal((await form(fields,{headers:{"Sec-Fetch-Site":"cross-site"}})).status,403);
  assert.equal((await form({...fields,csrf:"invalid"})).status,403);
  assert.equal((await form(fields,{headers:{"Content-Type":"application/json"}})).status,415);
  assert.equal((await form(fields,{body:"title=one&title=two"})).status,400);
  assert.equal((await form(fields,{body:"body="+ "a".repeat(524289)})).status,413);
  assert.equal(count("blog_posts"),0);
});

test("validation, duplicate slug and stale revisions prevent unintended writes",async t=>{
  const {form,create,count,row}=fixture(t);
  for(const override of [{title:""},{title:"x".repeat(121)},{slug:"../unsafe"},{category:"invalid"},{body:""},{excerpt:""},{tags:"a,b,c,d,e,f,g,h,i"},{body:"x".repeat(30001)}]) {
    assert.equal((await form({...values,...override,intent:"publish"})).status,400);
  }
  const draft=await create();
  assert.equal((await form({...values,intent:"draft"})).status,409);
  assert.equal((await form({...values,id:draft.id,revision:99,intent:"draft"})).status,409);
  assert.equal(count("blog_posts"),1);
  assert.equal(count("blog_audit"),1);
  assert.equal(row().revision,1);
});

test("HTML, malicious links and SQL injection are not executed",async t=>{
  const {form,req,count}=fixture(t);
  const malicious={...values,title:'<script>alert(1)</script>',slug:"safe-test",body:'<script>alert(1)</script>\n\n[click](javascript:alert(1))\n\n![bad](https://evil.example/x.png)\n\n[valid](https://example.com)\n\n\' OR 1=1 --',intent:"publish"};
  assert.equal((await form(malicious)).status,303);
  const html=await (await req("/blog/safe-test")).text();
  assert.doesNotMatch(html,/<script|href="javascript:|<img[^>]+evil\.example/i);
  assert.match(html,/&lt;script&gt;/);
  assert.match(html,/href="https:\/\/example\.com"/);
  assert.equal(count("blog_posts"),1);
  assert.equal((await req("/api/blog?category=%27%20OR%201=1")).status,400);
});

test("no database or missing migration fails closed while existing archive remains public",async t=>{
  const {req,env}=fixture(t);
  const bad={...env,BLOG_DB:undefined};
  assert.equal((await req("/admin/blog",{env:bad})).status,503);
  assert.equal((await req("/api/blog",{env:bad})).status,503);
  assert.equal((await req("/checking-in-on-development.html",{env:bad})).status,200);
  assert.equal((await req("/admin/blog",{env:{...env,BLOG_DB:{prepare(){throw new Error("private database details")}}}})).status,503);
});

test("public API pagination, HEAD and method restrictions",async t=>{
  const {req,form}=fixture(t);
  for(let i=0;i<13;i++) assert.equal((await form({...values,slug:"post-"+i,intent:"publish"})).status,303);
  const first=await (await req("/api/blog")).json();
  const second=await (await req("/api/blog?page=2")).json();
  assert.equal(first.posts.length,12);
  assert.equal(first.hasMore,true);
  assert.equal(second.posts.length,1);
  assert.equal(second.hasMore,false);
  assert.equal((await req("/api/blog?page=0")).status,400);
  const head=await req("/blog/post-1",{method:"HEAD"});
  assert.equal(head.status,200);
  assert.equal(await head.text(),"");
  assert.equal((await req("/api/blog",{method:"POST"})).status,405);
  assert.equal((await req("/admin/blog/new",{method:"DELETE"})).status,405);
});
