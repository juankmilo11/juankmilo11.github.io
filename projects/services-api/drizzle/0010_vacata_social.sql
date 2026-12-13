-- Ephemeral public keys and encrypted mailboxes only; no plaintext chat history.
-- Preserve existing live rows; the next heartbeat binds them to its session.
ALTER TABLE lbds_presence ADD COLUMN session_hash TEXT;
CREATE TABLE vacata_chat_presence (
 user_id TEXT PRIMARY KEY REFERENCES lbds_users(id) ON DELETE CASCADE,
 session_hash TEXT NOT NULL REFERENCES lbds_sessions(token_hash) ON DELETE CASCADE,
 key_id TEXT NOT NULL,
 public_key TEXT NOT NULL,
 seen_at INTEGER NOT NULL
);
CREATE INDEX vacata_chat_presence_seen ON vacata_chat_presence(seen_at);
CREATE TABLE vacata_chat_messages (
 id TEXT NOT NULL,
 sender_id TEXT NOT NULL REFERENCES lbds_users(id) ON DELETE CASCADE,
 recipient_id TEXT NOT NULL REFERENCES lbds_users(id) ON DELETE CASCADE,
 sender_session TEXT NOT NULL REFERENCES lbds_sessions(token_hash) ON DELETE CASCADE,
 recipient_session TEXT NOT NULL REFERENCES lbds_sessions(token_hash) ON DELETE CASCADE,
 sender_key_id TEXT NOT NULL,
 recipient_key_id TEXT NOT NULL,
 sender_public_key TEXT NOT NULL,
 iv TEXT NOT NULL,
 ciphertext TEXT NOT NULL,
 created_at INTEGER NOT NULL,
 expires_at INTEGER NOT NULL,
 PRIMARY KEY(id,recipient_id),
 CHECK(sender_id<>recipient_id)
);
CREATE INDEX vacata_chat_inbox ON vacata_chat_messages(recipient_id,expires_at);
-- An opaque, short-lived fingerprint makes retries idempotent without retaining text.
CREATE TABLE vacata_chat_receipts (
 id TEXT PRIMARY KEY,
 sender_id TEXT NOT NULL REFERENCES lbds_users(id) ON DELETE CASCADE,
 fingerprint TEXT NOT NULL,
 expires_at INTEGER NOT NULL
);
