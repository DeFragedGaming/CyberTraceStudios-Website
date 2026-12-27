export const categories = ["Studio news", "Development", "Release notes", "Cybersecurity", "Community"];
export const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const idPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const summaryColumns = "slug, title, excerpt, category, tags, published_at";
const pageSize = 12;
const adminPageSize = 25;

export class BlogError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}
export function requireDatabase(env) {
  if (!env.BLOG_DB || typeof env.BLOG_DB.prepare !== "function") throw new BlogError("Blog storage is not connected yet. Apply the D1 setup instructions.", 503);
  return env.BLOG_DB;
}
export function pageNumber(value) {
  if (value == null || value === "") return 1;
  if (!/^\d{1,3}$/.test(String(value))) throw new BlogError("Invalid page.");
  const n = Number(value);
  if (n < 1 || n > 100) throw new BlogError("Invalid page.");
  return n;
}
function resultRows(result) { return result.results || []; }
function tagsFromJson(value) {
  try {
    const arr = JSON.parse(value);
    return Array.isArray(arr) ? arr.filter(x => typeof x === "string").slice(0, 8) : [];
  } catch { return []; }
}
function postRow(row) { return row ? { ...row, tags: tagsFromJson(row.tags) } : null; }
function summary(row) {
  return { slug: row.slug, title: row.title, excerpt: row.excerpt, category: row.category, tags: tagsFromJson(row.tags), publishedAt: row.published_at };
}
export function createSlug(title) {
  return title.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80).replace(/-+$/g, "");
}
function bounded(value, max, label, required = false) {
  const s = String(value ?? "").trim();
  if (s.length > max || (required && !s)) throw new BlogError(label + (required ? " is required and must be" : " must be") + " at most " + max + " characters.");
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(s)) throw new BlogError(label + " contains unsupported control characters.");
  return s;
}
export function validateInput(input, publish = false) {
  const title = bounded(input.title, 120, "Title", true);
  const slug = bounded(input.slug, 80, "Slug") || createSlug(title);
  if (slug && !slugPattern.test(slug)) throw new BlogError("Use lowercase letters, numbers and single hyphens in the URL slug.");
  const excerpt = bounded(input.excerpt, 280, "Summary", publish);
  const body = bounded(input.body, 30000, "Article", publish);
  const category = String(input.category || "");
  if (!categories.includes(category)) throw new BlogError("Choose a valid category.");
  const rawTags = bounded(input.tags, 280, "Tags");
  const tags = [...new Set(rawTags.split(",").map(v => v.trim()).filter(Boolean))];
  if (tags.length > 8 || tags.some(t => t.length > 32 || /[\r\n\t]/.test(t))) throw new BlogError("Use up to 8 comma-separated tags of 32 characters each.");
  return { title, slug, excerpt, body, category, tags };
}
export function parseRevision(value) {
  if (!/^\d{1,9}$/.test(String(value)) || Number(value) < 1) throw new BlogError("Invalid post revision.");
  return Number(value);
}
export async function getPost(db, id) {
  if (!idPattern.test(id)) throw new BlogError("Post not found.", 404);
  const row = await db.prepare("SELECT * FROM blog_posts WHERE id = ?").bind(id).first();
  if (!row) throw new BlogError("Post not found.", 404);
  return postRow(row);
}
export async function listPublic(db, page = 1, category = "") {
  if (category && !categories.includes(category)) throw new BlogError("Unknown category.");
  const where = category ? "status = 'published' AND category = ?" : "status = 'published'";
  const args = [...(category ? [category] : []), pageSize + 1, (page - 1) * pageSize];
  const result = await db.prepare("SELECT " + summaryColumns + " FROM blog_posts WHERE " + where + " ORDER BY published_at DESC, slug ASC LIMIT ? OFFSET ?").bind(...args).all();
  const rows = resultRows(result);
  return { posts: rows.slice(0, pageSize).map(summary), page, hasMore: rows.length > pageSize };
}
export async function publicPost(db, slug) {
  if (slug.length > 80 || !slugPattern.test(slug)) return null;
  const row = await db.prepare("SELECT " + summaryColumns + ", body FROM blog_posts WHERE slug = ? AND status = 'published'").bind(slug).first();
  return row ? { ...summary(row), body: row.body } : null;
}
export async function listAdmin(db, status = "all", page = 1) {
  if (!["all","draft","published","trash"].includes(status)) throw new BlogError("Unknown status.");
  const where = status === "all" ? "status != 'trash'" : "status = ?";
  const args = [...(status === "all" ? [] : [status]), adminPageSize + 1, (page - 1) * adminPageSize];
  const result = await db.prepare("SELECT id, slug, title, category, status, updated_at, published_at, revision FROM blog_posts WHERE " + where + " ORDER BY updated_at DESC, id ASC LIMIT ? OFFSET ?").bind(...args).all();
  const rows = resultRows(result);
  return { posts: rows.slice(0, adminPageSize), status, page, hasMore: rows.length > adminPageSize };
}
export async function listAudit(db) {
  return resultRows(await db.prepare("SELECT post_slug, action, actor, occurred_at, revision FROM blog_audit ORDER BY id DESC LIMIT 25").all());
}
async function ensureUniqueSlug(db, slug, id) {
  const row = await db.prepare("SELECT id FROM blog_posts WHERE slug = ?").bind(slug).first();
  if (row && row.id !== id) throw new BlogError("Another post already uses that URL slug. Choose a different one.", 409);
}
function changed(result) {
  if (!(result.meta?.changes > 0)) throw new BlogError("This post changed in another session. Reload it before saving again.", 409);
}
export async function savePost(db, input, identity, intent) {
  if (!["draft","publish","update"].includes(intent)) throw new BlogError("Unknown save action.");
  const id = input.id || crypto.randomUUID();
  const old = input.id ? await getPost(db, id) : null;
  if (old && old.status === "trash") throw new BlogError("Restore this post before editing.", 409);
  if (intent === "update" && old?.status !== "published") throw new BlogError("Only a published post can be updated.", 409);
  if (old?.status === "published" && intent !== "update") throw new BlogError("Use Update published post or Unpublish.", 409);
  const data = validateInput(input, intent !== "draft");
  if (!data.slug) data.slug = "post-" + id.slice(0, 8);
  if (old?.published_at && data.slug !== old.slug) throw new BlogError("The URL slug is locked after first publication.");
  await ensureUniqueSlug(db, data.slug, id);
  const now = new Date().toISOString();
  const status = intent === "draft" ? "draft" : "published";
  const publishedAt = old?.published_at || (status === "published" ? now : null);
  const action = intent === "publish" ? "published" : intent === "update" ? "updated-published" : old ? "updated-draft" : "created-draft";
  try {
    if (old) {
      const revision = parseRevision(input.revision);
      changed(await db.prepare("UPDATE blog_posts SET slug=?, title=?, excerpt=?, body=?, category=?, tags=?, status=?, updated_at=?, published_at=?, revision=revision+1, updated_by=?, last_action=? WHERE id=? AND revision=? AND status=?")
        .bind(data.slug, data.title, data.excerpt, data.body, data.category, JSON.stringify(data.tags), status, now, publishedAt, identity.email, action, id, revision, old.status).run());
    } else {
      changed(await db.prepare("INSERT INTO blog_posts(id,slug,title,excerpt,body,category,tags,status,created_at,updated_at,published_at,revision,updated_by,last_action) VALUES (?,?,?,?,?,?,?,?,?,?,?,1,?,?)")
        .bind(id, data.slug, data.title, data.excerpt, data.body, data.category, JSON.stringify(data.tags), status, now, now, publishedAt, identity.email, action).run());
    }
  } catch (error) {
    if (/UNIQUE constraint|SQLITE_CONSTRAINT_UNIQUE/i.test(String(error))) throw new BlogError("Another post already uses that URL slug. Choose a different one.", 409);
    throw error;
  }
  return getPost(db, id);
}
export async function changeStatus(db, input, identity) {
  const old = await getPost(db, input.id || "");
  const revision = parseRevision(input.revision);
  const actions = {
    unpublish: { from: ["published"], to: "draft", action: "unpublished" },
    trash: { from: ["draft","published"], to: "trash", action: "trashed" },
    restore: { from: ["trash"], to: "draft", action: "restored-draft" }
  };
  const action = Object.hasOwn(actions,input.intent) ? actions[input.intent] : null;
  if (!action || !action.from.includes(old.status)) throw new BlogError("That status change is not available.", 409);
  changed(await db.prepare("UPDATE blog_posts SET status=?, updated_at=?, revision=revision+1, updated_by=?, last_action=? WHERE id=? AND revision=? AND status=?")
    .bind(action.to, new Date().toISOString(), identity.email, action.action, old.id, revision, old.status).run());
  return getPost(db, old.id);
}
