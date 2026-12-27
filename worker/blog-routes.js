import { BlogError, requireDatabase, pageNumber, listPublic, publicPost, listAdmin, listAudit, getPost, validateInput, savePost, changeStatus } from "./blog-store.js";
import { csrfFor, readBlogForm } from "./blog-csrf.js";
import { renderBlogList, renderEditor, renderAudit, renderBlogError, renderPublicArticle } from "./blog-view.js";

const notices = { draft: "Draft saved.", publish: "Article published.", update: "Published article updated.", unpublish: "Article unpublished and saved as a draft.", trash: "Article moved to trash.", restore: "Article restored as a draft." };
const emptyPost = () => ({ title:"", excerpt:"", slug:"", body:"", category:"Studio news", tags:[], status:"draft" });
const adminCsp = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'self'";
const publicCsp = "default-src 'none'; style-src 'self'; img-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'none'";

const editorResponse = (reply, html, status = 200) => reply(html, status, "text/html", {
  "Content-Security-Policy": adminCsp,
  "Referrer-Policy": "same-origin"
});

function redirect(reply, location) { return reply("", 303, "text/plain", { Location: location }); }
function failure(error) { return error instanceof BlogError ? error : new BlogError("Blog storage is temporarily unavailable. Confirm the D1 binding and migration.", 503); }

export async function adminBlog(request, env, identity, url, reply) {
  const path = url.pathname;
  let fields;
  let csrf;
  let existing = null;
  try {
    if (!["GET","HEAD","POST"].includes(request.method)) return reply("Method not allowed",405,"text/plain",{Allow:"GET, HEAD, POST"});
    const db = requireDatabase(env);
    csrf = await csrfFor(request);
    if (request.method === "POST") {
      if (!["/admin/blog/save","/admin/blog/status"].includes(path)) return reply("Method not allowed",405,"text/plain",{Allow:"GET, HEAD"});
      fields = await readBlogForm(request);
      if (path === "/admin/blog/status") {
        const post = await changeStatus(db, fields, identity);
        return redirect(reply, "/admin/blog/edit/" + post.id + "?notice=" + fields.intent);
      }
      if (fields.id) existing = await getPost(db, fields.id);
      if (fields.intent === "preview") {
        const data = validateInput(fields, false);
        if (existing?.status === "trash") throw new BlogError("Restore this post before editing.",409);
        const post = { ...(existing || emptyPost()), ...data, revision: fields.revision, tags:data.tags };
        return editorResponse(reply, renderEditor(post, csrf, { preview: data }));
      }
      const post = await savePost(db, fields, identity, fields.intent);
      return redirect(reply, "/admin/blog/edit/" + post.id + "?notice=" + fields.intent);
    }
    if (path === "/admin/blog" || path === "/admin/blog/") {
      const data = await listAdmin(db, url.searchParams.get("status") || "all", pageNumber(url.searchParams.get("page")));
      return editorResponse(reply, renderBlogList(data));
    }
    if (path === "/admin/blog/new") return editorResponse(reply, renderEditor(emptyPost(), csrf));
    if (path === "/admin/blog/audit") return editorResponse(reply, renderAudit(await listAudit(db)));
    if (path.startsWith("/admin/blog/edit/")) {
      const id = path.slice("/admin/blog/edit/".length);
      const post = await getPost(db,id);
      return editorResponse(reply, renderEditor(post, csrf, { notice: Object.hasOwn(notices, url.searchParams.get("notice")) ? notices[url.searchParams.get("notice")] : "" }));
    }
    return reply("Admin page not found",404);
  } catch (raw) {
    const error = failure(raw);
    if (fields && csrf && path === "/admin/blog/save" && error.status < 500 && (!fields.id || existing)) {
      const post = { ...(existing || emptyPost()), id: fields.id || "", revision: fields.revision || "", title: fields.title || "", slug: fields.slug || "", excerpt: fields.excerpt || "", body: fields.body || "", category: fields.category || "Studio news", tags: fields.tags || "" };
      return editorResponse(reply, renderEditor(post, csrf, { error: error.message }), error.status);
    }
    return editorResponse(reply, renderBlogError(error.message,error.status),error.status);
  }
}

export async function publicBlog(request, env, url, reply, json) {
  if (!["GET","HEAD"].includes(request.method)) return reply("Method not allowed",405,"text/plain",{Allow:"GET, HEAD"});
  const api = url.pathname === "/api/blog";
  try {
    const db = requireDatabase(env);
    if (api) {
      const result = await listPublic(db, pageNumber(url.searchParams.get("page")), url.searchParams.get("category") || "");
      return json(result);
    }
    const slug = url.pathname.slice("/blog/".length);
    if (!slug || slug.includes("/")) return reply("Article not found",404);
    const post = await publicPost(db, slug);
    if (!post) return reply("Article not found",404);
    const response = reply(renderPublicArticle(post),200,"text/html",{ "Content-Security-Policy": publicCsp, "X-Robots-Tag": "index, follow" });
    return response;
  } catch (raw) {
    const error = failure(raw);
    return api ? json({error: error.status >= 500 ? "Journal temporarily unavailable" : error.message},error.status) : reply(error.status >= 500 ? "Journal temporarily unavailable" : "Article not found",error.status);
  }
}