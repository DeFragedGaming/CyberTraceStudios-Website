import React from "react";
import { renderToStaticMarkup } from "react-dom/server.edge";
import { categories } from "./blog-store.js";
import { renderMarkdown } from "./blog-markdown.js";

const h = React.createElement;
const base = "https://cybertracestudios.com";
const statusNames = { all: "All posts", draft: "Drafts", published: "Published", trash: "Trash" };

function documentHtml(title, content, { admin = true, script = false, description = "", canonical = "" } = {}) {
  return "<!doctype html>" + renderToStaticMarkup(h("html", { lang: "en" },
    h("head", null,
      h("meta", { charSet: "utf-8" }),
      h("meta", { name: "viewport", content: "width=device-width, initial-scale=1" }),
      admin ? h("meta", { name: "robots", content: "noindex, nofollow" }) : null,
      description ? h("meta", { name: "description", content: description }) : null,
      canonical ? h("link", { rel: "canonical", href: canonical }) : null,
      !admin ? h(React.Fragment, null, h("meta", { property: "og:title", content: title }), h("meta", { property: "og:description", content: description }), h("meta", { property: "og:type", content: "article" }), h("meta", { property: "og:url", content: canonical })) : null,
      h("title", null, title + " | CyberTrace Studios"),
      h("link", { rel: "icon", href: "/assets/mark.svg", type: "image/svg+xml" }),
      admin ? h("link", { rel: "stylesheet", href: "/assets/admin.css" }) : null,
      h("link", { rel: "stylesheet", href: "/assets/blog.css" }),
      script ? h("script", { src: "/assets/blog-editor.js", defer: true }) : null),
    h("body", { className: admin ? undefined : "public-article" },
      h("a", { className: "skip", href: "#main" }, "Skip to content"), content)));
}
function Brand({ href = "/admin" }) {
  return h("a", { className: "brand", href }, h("img", { src: "/assets/mark.svg", width: 40, height: 40, alt: "" }), h("span", null, "CYBERTRACE", h("b", null, "STUDIOS")));
}
function AdminFrame({ title, active = "posts", children }) {
  const links = [
    ["/admin", "Overview", ""], ["/admin/blog", "Development journal", "posts"],
    ["/admin/blog/audit", "Activity log", "audit"], ["/admin/media", "Artwork & media", ""], ["/admin/wiki", "Wiki manager", ""], ["/admin/wiki/mods", "Mod manager", ""], ["/admin#content", "Content modules", ""], ["/admin#security", "Security & session", ""], ["/", "Public website", ""]
  ];
  return h("div", { className: "shell" },
    h("aside", { className: "sidebar" }, h(Brand), h("span", { className: "workspace-label" }, "Studio administration"),
      h("nav", { "aria-label": "Administrator navigation" }, links.map(([href,label,key]) => h("a", { href, key: href, "aria-current": key && key === active ? "page" : undefined }, label))),
      h("div", { className: "sidebar-footer" }, "CyberTrace Studios", h("span", null, "Admin console · v3.7.1"))),
    h("div", { className: "workspace" },
      h("header", { className: "topbar" }, h("div", { className: "crumb" }, "Administration", h("span", null, " / "), title), h("a", { className: "button secondary", href: "/cdn-cgi/access/logout" }, "Sign out")),
      h("main", { id: "main", className: "blog-admin" }, children, h("footer", null, "CyberTrace Studios", h("span", null, "v3.7.1 · Development journal")))));
}
function adminPage(title, content, active = "posts", script = false) {
  return documentHtml(title, h(AdminFrame, { title, active }, content), { admin: true, script });
}
function date(value) {
  if (!value || !Number.isFinite(Date.parse(value))) return "Not published";
  return new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(value));
}
function time(value) { return value ? new Date(value).toISOString().slice(0, 16).replace("T", " ") + " UTC" : "—"; }
function badge(status) { return h("span", { className: "blog-status " + status }, status === "trash" ? "Trashed" : status === "published" ? "Published" : "Draft"); }
function hero(title, description, actions) {
  return h("div", { className: "blog-titlebar" }, h("div", null, h("h1", null, title), h("p", null, description)), actions ? h("div", { className: "blog-actions" }, actions) : null);
}
function hidden(name, value = "") { return h("input", { type: "hidden", name, value }); }
function pager(baseUrl, page, hasMore) {
  return h("div", { className: "blog-pager" }, page > 1 ? h("a", { className: "button secondary", href: baseUrl + (page - 1) }, "Previous") : null, h("span", null, "Page " + page), hasMore && page < 100 ? h("a", { className: "button secondary", href: baseUrl + (page + 1) }, "Next") : null);
}
export function renderBlogList(data, notice = "") {
  const filterHref = status => "/admin/blog?status=" + status;
  return adminPage("Development journal", h(React.Fragment, null,
    hero("Development journal", "Write updates, manage drafts and publish studio news.", [
      h("a", { key: "public", className: "button secondary", href: "/blog.html" }, "View public journal"),
      h("a", { key: "new", className: "button primary", href: "/admin/blog/new" }, "New post")
    ]),
    notice ? h("div", { className: "blog-notice", role: "status" }, notice) : null,
    h("div", { className: "blog-filterbar" }, h("div", { className: "blog-tabs", "aria-label": "Filter posts" }, Object.entries(statusNames).map(([key,label]) => h("a", { href: filterHref(key), key, className: data.status === key ? "selected" : "", "aria-current": data.status === key ? "page" : undefined }, label))), h("a", { href: "/admin/blog/audit", className: "module-link" }, "Activity log")),
    h("div", { className: "blog-panel" }, data.posts.length ? h("div", { className: "post-table" },
      h("div", { className: "post-row post-table-head", "aria-hidden": true }, h("span", null, "Post"), h("span", null, "Status"), h("span", null, "Last updated"), h("span", null, "Actions")),
      data.posts.map(post => h("article", { key: post.id, className: "post-row" },
        h("div", { className: "post-title" }, h("a", { href: "/admin/blog/edit/" + post.id }, post.title), h("small", null, post.category + " · /blog/" + post.slug)),
        badge(post.status), h("time", { dateTime: post.updated_at }, date(post.updated_at)),
        h("div", { className: "post-row-actions" }, h("a", { className: "button secondary", href: "/admin/blog/edit/" + post.id }, post.status === "trash" ? "Manage" : "Edit"),
          post.status === "published" ? h("a", { className: "module-link", href: "/blog/" + post.slug }, "View") : null)))) : h("div", { className: "blog-empty" }, h("h2", null, data.status === "trash" ? "Trash is empty" : "No posts here yet"), h("p", null, data.status === "trash" ? "Trashed posts can be restored as drafts." : "Create a post and save it as a draft or publish it when ready."), data.status !== "trash" ? h("a", { className: "button primary", href: "/admin/blog/new" }, "Create a post") : null)),
    pager(filterHref(data.status) + "&page=", data.page, data.hasMore),
    h("div", { className: "blog-legacy" }, h("strong", null, "Existing journal archive"), h("p", null, "Your original development article remains public and unchanged."), h("a", { className: "module-link", href: "/checking-in-on-development.html" }, "Read existing article"))));
}

function field(label, name, defaultValue, attrs = {}) {
  return h("label", { className: "editor-field" }, h("span", null, label), h("input", { name, defaultValue, ...attrs }));
}
function statusForm(post, csrf) {
  if (!post.id) return null;
  const actions = post.status === "trash" ? [["restore","Restore as draft"]] : [...(post.status === "published" ? [["unpublish","Unpublish"]] : []),["trash","Move to trash"]];
  return h("section", { className: "blog-panel editor-side-panel" }, h("h2", null, "Post management"),
    h("p", null, post.status === "trash" ? "This post is not public. Restore it to edit or publish again." : "Unpublish or move this post to trash. Trashed posts remain recoverable."),
    h("form", { method: "POST", action: "/admin/blog/status", className: "management-form" },
      hidden("csrf", csrf), hidden("id", post.id), hidden("revision", post.revision),
      actions.map(([intent,label]) => h("button", { key: intent, className: "button " + (intent === "trash" ? "danger" : "secondary"), type: "submit", name: "intent", value: intent, "data-confirm": intent === "trash" ? "Move this post to trash? It will no longer be public." : intent === "unpublish" ? "Unpublish this article?" : undefined }, label))));
}
const toolbar = [["bold","Bold"],["italic","Italic"],["heading","Heading"],["list","List"],["quote","Quote"],["code","Code"],["link","Link"],["image","Image"]];
export function renderEditor(post, csrf, { error = "", notice = "", preview = null } = {}) {
  const existing = Boolean(post.id);
  const isPublished = post.status === "published";
  const isTrash = post.status === "trash";
  const tagText = Array.isArray(post.tags) ? post.tags.join(", ") : post.tags || "";
  return adminPage(existing ? "Edit post" : "New post", h(React.Fragment, null,
    hero(existing ? "Edit post" : "Write a new post", existing ? "Update the article or change its publishing status." : "Create a development update, announcement or cybersecurity article.", h("a", { className: "button secondary", href: "/admin/blog" }, "Back to posts")),
    error ? h("div", { className: "blog-alert", role: "alert" }, error) : null,
    notice ? h("div", { className: "blog-notice", role: "status" }, notice) : null,
    isTrash ? h(React.Fragment, null, h("div", { className: "blog-panel editor-side-panel" }, badge("trash"), h("h2", null, post.title), h("p", null, post.excerpt || "No summary")), statusForm(post, csrf)) :
      h(React.Fragment, null,
        h("form", { method: "POST", action: "/admin/blog/save", className: "editor-grid", id: "post-editor" },
          hidden("csrf", csrf), hidden("id", post.id || ""), hidden("revision", post.revision || ""),
          h("section", { className: "blog-panel editor-main" }, h("div", { className: "editor-section-head" }, h("h2", null, "Content"), badge(post.status || "draft")),
            field("Title", "title", post.title || "", { required: true, maxLength: 120, placeholder: "Give your update a title" }),
            h("label", { className: "editor-field" }, h("span", null, "Short summary"), h("textarea", { name: "excerpt", rows: 3, maxLength: 280, defaultValue: post.excerpt || "", placeholder: "A short description for the journal and search results." })),
            h("div", { className: "editor-field" }, h("label", { htmlFor: "post-body" }, "Article"), h("div", { className: "editor-toolbar", role: "toolbar", "aria-label": "Article formatting" }, toolbar.map(([format,label]) => h("button", { type: "button", key: format, "data-format": format, className: "format-" + format }, label))),
              h("textarea", { id: "post-body", name: "body", rows: 16, maxLength: 30000, defaultValue: post.body || "", placeholder: "Write your update here. Select text and use the toolbar to format it." }), h("small", null, "Formatting supports headings, bold, italics, lists, quotes, code, links and public media images. Copy an image URL from Artwork & media. Preview before publishing.")),
            h("div", { className: "editor-actions" }, h("button", { className: "button secondary", type: "submit", name: "intent", value: "preview", formAction: "/admin/blog/save#preview" }, "Preview"),
              !isPublished ? h("button", { className: "button secondary", type: "submit", name: "intent", value: "draft" }, "Save draft") : null,
              h("button", { className: "button primary", type: "submit", name: "intent", value: isPublished ? "update" : "publish", "data-confirm": isPublished ? "Update the public article?" : "Publish this article to the public website?" }, isPublished ? "Update published post" : "Publish post"))),
          h("aside", { className: "editor-side" },
            h("section", { className: "blog-panel editor-side-panel" }, h("h2", null, "Publishing"),
              h("label", { className: "editor-field" }, h("span", null, "Category"), h("select", { name: "category", defaultValue: post.category || categories[0] }, categories.map(c => h("option", { key: c, value: c }, c)))),
              field("Tags", "tags", tagText, { maxLength: 280, placeholder: "game-dev, update" }),
              h("small", null, "Separate up to eight tags with commas."),
              field("URL slug", "slug", post.slug || "", { maxLength: 80, readOnly: Boolean(post.published_at), placeholder: "generated-from-title" }),
              h("small", null, post.published_at ? "The URL is locked after first publication." : "Leave empty to generate from the title."),
              h("div", { className: "editor-meta" }, h("span", null, "First published"), h("strong", null, date(post.published_at)), h("span", null, "Last updated"), h("strong", null, post.updated_at ? time(post.updated_at) : "Not saved")),
              isPublished ? h("a", { className: "button secondary", href: "/blog/" + post.slug }, "View live article") : null))),
        preview ? h("section", { className: "blog-panel blog-preview", id: "preview" }, h("div", { className: "editor-section-head" }, h("h2", null, "Article preview"), h("span", { className: "blog-status draft" }, "Not saved")), h(ArticleBody, { post: preview })) : null,
        statusForm(post, csrf))), "posts", true);
}
function ArticleBody({ post }) {
  return h("article", { className: "journal-article" },
    h("div", { className: "article-meta" }, h("span", { className: "article-category" }, post.category), post.publishedAt ? h("time", { dateTime: post.publishedAt }, date(post.publishedAt)) : null),
    h("h1", null, post.title), h("p", { className: "article-summary" }, post.excerpt),
    h("div", { className: "article-byline" }, h("img", { src: "/assets/mark.svg", alt: "", width: 36, height: 36 }), h("span", null, "CyberTrace Studios")),
    h("div", { className: "article-body", dangerouslySetInnerHTML: { __html: renderMarkdown(post.body) } }),
    post.tags?.length ? h("div", { className: "article-tags" }, post.tags.map(tag => h("span", { key: tag }, tag))) : null);
}
export function renderAudit(rows) {
  return adminPage("Activity log", h(React.Fragment, null,
    hero("Activity log", "Recent publishing and editing activity recorded by the server.", h("a", { className: "button secondary", href: "/admin/blog" }, "Back to posts")),
    h("div", { className: "blog-panel" }, rows.length ? h("div", { className: "audit-list" }, rows.map((row,i) => h("article", { className: "audit-row", key: i }, h("div", null, h("strong", null, row.action.replaceAll("-", " ")), h("p", null, row.post_slug + " · revision " + row.revision)), h("div", null, h("time", { dateTime: row.occurred_at }, time(row.occurred_at)), h("p", null, row.actor))))) : h("div", { className: "blog-empty" }, h("h2", null, "No activity yet"), h("p", null, "Changes will appear here when you create or update a post.")))));
}
export function renderBlogError(message, status = 503) {
  return adminPage("Development journal", h(React.Fragment, null, hero(status === 503 ? "Blog storage unavailable" : "Unable to complete request", message, h("a", { className: "button secondary", href: "/admin/blog" }, "Back to posts")), h("a", { className: "module-link", href: "/admin" }, "Return to dashboard")));
}
export function renderPublicArticle(post) {
  const nav = [["/","Home"],["/games.html","Games"],["/mods.html","Mods"],["/cybersecurity.html","Cybersecurity"],["/blog.html","Blog"],["/wiki","Wiki"],["/about.html","About"]];
  return documentHtml(post.title, h(React.Fragment, null,
    h("header", { className: "article-header" }, h("div", { className: "article-nav" }, h(Brand, {href:"/"}), h("nav", {"aria-label":"Main navigation"}, nav.map(([href,label]) => h("a", {href,key:href,"aria-current":label==="Blog"?"page":undefined}, label))))),
    h("main", { id:"main", className: "article-page" }, h("a", { className: "article-back", href: "/blog.html" }, "All studio news"), h(ArticleBody, { post }), h("a", { className:"article-back", href:"/blog.html" }, "Back to the journal")),
    h("footer", { className:"article-footer" }, h("span", null, "CyberTrace Studios"), h("a", {href:"/admin"}, "Admin login"))),
    { admin:false, description:post.excerpt, canonical:base + "/blog/" + post.slug });
}
