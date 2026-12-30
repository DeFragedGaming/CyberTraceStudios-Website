CREATE TABLE IF NOT EXISTS wiki_projects (
  slug TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  parent_slug TEXT REFERENCES wiki_projects(slug),
  status TEXT NOT NULL CHECK(status IN ('draft','public')),
  version TEXT NOT NULL DEFAULT '',
  minecraft TEXT NOT NULL DEFAULT '',
  loader TEXT NOT NULL DEFAULT '',
  media_id TEXT NOT NULL DEFAULT '',
  revision INTEGER NOT NULL DEFAULT 1 CHECK(revision >= 1),
  updated_at TEXT NOT NULL,
  actor TEXT NOT NULL,
  CHECK(parent_slug IS NULL OR parent_slug <> slug)
);

INSERT OR IGNORE INTO wiki_projects(slug,name,description,status,updated_at,actor) VALUES
('ex-materia','Ex Materia','Resource generation, progression and mechanics.','public',strftime('%Y-%m-%dT%H:%M:%fZ','now'),'migration'),
('fungal-harvest','Fungal Harvest','Mushroom cultivation and resource production.','public',strftime('%Y-%m-%dT%H:%M:%fZ','now'),'migration'),
('veinlink','Veinlink','Mining and vein mining documentation.','public',strftime('%Y-%m-%dT%H:%M:%fZ','now'),'migration');

INSERT OR IGNORE INTO wiki_projects(slug,name,description,parent_slug,status,updated_at,actor) VALUES
('skyhaven','Skyhaven','Ex Materia starter worlds and island setup.','ex-materia','public',strftime('%Y-%m-%dT%H:%M:%fZ','now'),'migration');

CREATE INDEX IF NOT EXISTS idx_wiki_projects_parent ON wiki_projects(parent_slug,status,name);

CREATE TRIGGER IF NOT EXISTS wiki_project_parent_insert BEFORE INSERT ON wiki_projects
WHEN NEW.parent_slug IS NOT NULL AND NOT EXISTS (SELECT 1 FROM wiki_projects WHERE slug=NEW.parent_slug AND parent_slug IS NULL)
BEGIN
  SELECT RAISE(ABORT,'invalid_wiki_project_parent');
END;

CREATE TRIGGER IF NOT EXISTS wiki_project_structure_update BEFORE UPDATE ON wiki_projects
WHEN NEW.slug <> OLD.slug OR NEW.parent_slug IS NOT OLD.parent_slug
BEGIN
  SELECT RAISE(ABORT,'wiki_project_path_locked');
END;
