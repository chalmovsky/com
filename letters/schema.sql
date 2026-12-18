CREATE TABLE IF NOT EXISTS readers (
  email TEXT PRIMARY KEY,
  joined TEXT NOT NULL DEFAULT (date('now'))
);
