// WebAuthn challenge storage using SQLite for persistence across requests
import db from "./db";

// Clean up expired challenges (older than 5 minutes)
function cleanupExpired() {
  try {
    db.prepare(
      `DELETE FROM webauthn_challenges WHERE created_at < datetime('now', '-5 minutes')`,
    ).run();
  } catch {
    // Table may not exist yet on first import
  }
}

export const challenges = {
  set(username: string, challenge: string) {
    cleanupExpired();
    db.prepare(
      `INSERT OR REPLACE INTO webauthn_challenges (username, challenge, type, created_at) VALUES (?, ?, 'register', CURRENT_TIMESTAMP)`,
    ).run(username, challenge);
  },
  get(username: string): string | undefined {
    cleanupExpired();
    const row = db
      .prepare(
        `SELECT challenge FROM webauthn_challenges WHERE username = ? AND type = 'register'`,
      )
      .get(username) as { challenge: string } | undefined;
    return row?.challenge;
  },
  delete(username: string) {
    db.prepare(
      `DELETE FROM webauthn_challenges WHERE username = ? AND type = 'register'`,
    ).run(username);
  },
};

export const loginChallenges = {
  set(username: string, challenge: string) {
    cleanupExpired();
    db.prepare(
      `INSERT OR REPLACE INTO webauthn_challenges (username, challenge, type, created_at) VALUES (?, ?, 'login', CURRENT_TIMESTAMP)`,
    ).run(username, challenge);
  },
  get(username: string): string | undefined {
    cleanupExpired();
    const row = db
      .prepare(
        `SELECT challenge FROM webauthn_challenges WHERE username = ? AND type = 'login'`,
      )
      .get(username) as { challenge: string } | undefined;
    return row?.challenge;
  },
  delete(username: string) {
    db.prepare(
      `DELETE FROM webauthn_challenges WHERE username = ? AND type = 'login'`,
    ).run(username);
  },
};
