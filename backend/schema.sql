BEGIN;
CREATE TABLE players (
 id uuid PRIMARY KEY, name text UNIQUE NOT NULL, password_hash text NOT NULL,
 balance bigint NOT NULL DEFAULT 200 CHECK(balance>=0),
 xp bigint NOT NULL DEFAULT 0 CHECK(xp>=0),
 game jsonb NOT NULL DEFAULT '{"stock":{"sg_all":10,"sg_shu":5,"sg_wei":5,"sg_wu":5},"draws":0,"pityR":0,"pitySR":0,"gotR":false,"gotSR":false,"recentWishes":[],"rareClaimCount":0,"basicReadyAt":0}',
 save jsonb NOT NULL DEFAULT '{}', save_version bigint NOT NULL DEFAULT 0
);
CREATE TABLE sessions (digest text PRIMARY KEY, player uuid NOT NULL REFERENCES players, expires timestamptz NOT NULL);
CREATE INDEX sessions_player ON sessions(player);
CREATE TABLE cards (
 id uuid PRIMARY KEY, owner uuid NOT NULL REFERENCES players, slice_key text NOT NULL,
 wish_id int NOT NULL, pack_id text NOT NULL, rarity text NOT NULL
);
CREATE INDEX cards_owner ON cards(owner,slice_key);
CREATE TABLE listings (
 id uuid PRIMARY KEY, card uuid NOT NULL REFERENCES cards, seller uuid NOT NULL REFERENCES players,
 price int NOT NULL CHECK(price>0), state text NOT NULL CHECK(state IN ('open','sold','cancelled')),
 buyer uuid REFERENCES players, created timestamptz NOT NULL DEFAULT now(), closed timestamptz
);
CREATE UNIQUE INDEX listed_once ON listings(card) WHERE state='open';
CREATE INDEX listings_feed ON listings(created DESC,id) WHERE state='open';
CREATE TABLE receipts (
 player uuid NOT NULL REFERENCES players, key uuid NOT NULL, action text NOT NULL, response jsonb NOT NULL,
 PRIMARY KEY(player,key)
);
CREATE INDEX players_rank ON players(xp DESC,name);
COMMIT;
