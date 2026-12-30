CREATE TABLE IF NOT EXISTS studio_media (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  mime TEXT NOT NULL CHECK (mime IN ('image/png','image/jpeg','image/webp')),
  encoded TEXT NOT NULL,
  bytes INTEGER NOT NULL CHECK (bytes BETWEEN 1 AND 1048576),
  status TEXT NOT NULL CHECK (status IN ('private','public')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  updated_by TEXT NOT NULL,
  CHECK (length(encoded) <= 1398104)
);

CREATE TABLE IF NOT EXISTS media_audit (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  media_id TEXT NOT NULL,
  action TEXT NOT NULL,
  actor TEXT NOT NULL,
  occurred_at TEXT NOT NULL
);

CREATE TRIGGER IF NOT EXISTS media_quota BEFORE INSERT ON studio_media
BEGIN
  SELECT CASE WHEN (SELECT COUNT(*) FROM studio_media) >= 100 OR (SELECT COALESCE(SUM(bytes),0) FROM studio_media) + NEW.bytes > 50331648 THEN RAISE(ABORT,'media_quota_exceeded') END;
END;

CREATE TRIGGER IF NOT EXISTS media_insert AFTER INSERT ON studio_media
BEGIN
  INSERT INTO media_audit(media_id,action,actor,occurred_at) VALUES(NEW.id,'uploaded-private',NEW.updated_by,NEW.created_at);
END;

CREATE TRIGGER IF NOT EXISTS media_update AFTER UPDATE ON studio_media
BEGIN
  INSERT INTO media_audit(media_id,action,actor,occurred_at) VALUES(NEW.id,NEW.status,NEW.updated_by,NEW.updated_at);
END;

CREATE TRIGGER IF NOT EXISTS media_delete AFTER DELETE ON studio_media
BEGIN
  INSERT INTO media_audit(media_id,action,actor,occurred_at) VALUES(OLD.id,'deleted',OLD.updated_by,OLD.updated_at);
END;

CREATE TABLE IF NOT EXISTS artwork_slots (
  project TEXT NOT NULL,
  slot TEXT NOT NULL CHECK (slot IN ('cover','banner','screenshot')),
  media_id TEXT NOT NULL REFERENCES studio_media(id),
  PRIMARY KEY(project,slot)
);

CREATE TABLE IF NOT EXISTS wiki_pages (
  id TEXT PRIMARY KEY,
  project TEXT NOT NULL,
  slug TEXT NOT NULL,
  title TEXT NOT NULL,
  kind TEXT NOT NULL,
  summary TEXT NOT NULL,
  body TEXT NOT NULL,
  version TEXT NOT NULL,
  minecraft TEXT NOT NULL,
  loader TEXT NOT NULL,
  media_id TEXT NOT NULL DEFAULT '',
  recipes TEXT NOT NULL DEFAULT '{}',
  drops TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL CHECK (status IN ('draft','published','trash')),
  revision INTEGER NOT NULL CHECK (revision >= 1),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  published_at TEXT,
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  UNIQUE(project,slug),
  CHECK (status != 'published' OR published_at IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS idx_wiki_public ON wiki_pages(status,project,kind,title);

CREATE INDEX IF NOT EXISTS idx_wiki_admin ON wiki_pages(status,updated_at DESC);

CREATE TABLE IF NOT EXISTS wiki_revisions (
  page_id TEXT NOT NULL,
  revision INTEGER NOT NULL,
  snapshot TEXT NOT NULL,
  action TEXT NOT NULL,
  actor TEXT NOT NULL,
  occurred_at TEXT NOT NULL,
  PRIMARY KEY(page_id,revision)
);

CREATE TRIGGER IF NOT EXISTS wiki_insert AFTER INSERT ON wiki_pages
BEGIN
  INSERT INTO wiki_revisions(page_id,revision,snapshot,action,actor,occurred_at) VALUES(NEW.id,NEW.revision,json_object('project',NEW.project,'slug',NEW.slug,'title',NEW.title,'kind',NEW.kind,'summary',NEW.summary,'body',NEW.body,'version',NEW.version,'minecraft',NEW.minecraft,'loader',NEW.loader,'media_id',NEW.media_id,'recipes',NEW.recipes,'drops',NEW.drops,'status',NEW.status),NEW.action,NEW.actor,NEW.updated_at);
END;

CREATE TRIGGER IF NOT EXISTS wiki_update AFTER UPDATE ON wiki_pages
BEGIN
  INSERT INTO wiki_revisions(page_id,revision,snapshot,action,actor,occurred_at) VALUES(NEW.id,NEW.revision,json_object('project',NEW.project,'slug',NEW.slug,'title',NEW.title,'kind',NEW.kind,'summary',NEW.summary,'body',NEW.body,'version',NEW.version,'minecraft',NEW.minecraft,'loader',NEW.loader,'media_id',NEW.media_id,'recipes',NEW.recipes,'drops',NEW.drops,'status',NEW.status),NEW.action,NEW.actor,NEW.updated_at);
END;
