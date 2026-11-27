CREATE TABLE bloomrank_sync (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  revision INTEGER NOT NULL DEFAULT 0,
  snapshot TEXT
);

INSERT INTO bloomrank_sync (id) VALUES (1);
