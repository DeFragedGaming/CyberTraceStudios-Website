CREATE TABLE IF NOT EXISTS blog_posts (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  excerpt TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL CHECK (category IN ('Studio news','Development','Release notes','Cybersecurity','Community')),
  tags TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL CHECK (status IN ('draft','published','trash')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  published_at TEXT,
  revision INTEGER NOT NULL DEFAULT 1 CHECK (revision >= 1),
  updated_by TEXT NOT NULL,
  last_action TEXT NOT NULL,
  CHECK (status != 'published' OR published_at IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS idx_blog_public ON blog_posts(status, published_at DESC, slug);
CREATE INDEX IF NOT EXISTS idx_blog_category ON blog_posts(status, category, published_at DESC, slug);
CREATE INDEX IF NOT EXISTS idx_blog_admin ON blog_posts(status, updated_at DESC, id);

CREATE TABLE IF NOT EXISTS blog_audit (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  post_id TEXT NOT NULL,
  post_slug TEXT NOT NULL,
  action TEXT NOT NULL,
  actor TEXT NOT NULL,
  occurred_at TEXT NOT NULL,
  revision INTEGER NOT NULL
);

CREATE TRIGGER IF NOT EXISTS blog_audit_insert AFTER INSERT ON blog_posts
BEGIN
  INSERT INTO blog_audit(post_id, post_slug, action, actor, occurred_at, revision)
  VALUES (NEW.id, NEW.slug, NEW.last_action, NEW.updated_by, NEW.updated_at, NEW.revision);
END;

CREATE TRIGGER IF NOT EXISTS blog_audit_update AFTER UPDATE ON blog_posts
BEGIN
  INSERT INTO blog_audit(post_id, post_slug, action, actor, occurred_at, revision)
  VALUES (NEW.id, NEW.slug, NEW.last_action, NEW.updated_by, NEW.updated_at, NEW.revision);
END;
