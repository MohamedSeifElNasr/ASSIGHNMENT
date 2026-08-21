import neo4j from "neo4j-driver";
import "dotenv/config";

/**
 * Single shared Neo4j driver instance (the driver is thread-safe and manages
 * its own connection pool — the Neo4j docs recommend exactly one per app).
 */

export class DatabaseError extends Error {
  constructor(message) {
    super(message);
    this.name = "DatabaseError";
  }
}

let driver = null;

function buildDriver() {
  const uri = process.env.COGNODB_URI;
  const username = process.env.COGNODB_USERNAME;
  const password = process.env.COGNODB_PASSWORD;

  if (!uri || !username || !password) {
    throw new DatabaseError(
      "Graph database is not configured. Set COGNODB_URI, COGNODB_USERNAME and COGNODB_PASSWORD (see .env.example).",
    );
  }

  // `bolt+s://` = Bolt over TLS, which is what CognoDB exposes.
  // disableLosslessIntegers: return plain JS numbers (our values are small).
  return neo4j.driver(uri, neo4j.auth.basic(username, password), {
    disableLosslessIntegers: true,
    connectionTimeout: 10_000,
  });
}

export function getDriver() {
  if (!driver) driver = buildDriver();
  return driver;
}

/** Run a parameterized query and return its records. */
export async function runQuery(cypher, params = {}) {
  let session;
  try {
    session = getDriver().session();
    const result = await session.run(cypher, params);
    return result.records;
  } catch (err) {
    // Translate driver errors into a friendly, user-facing message.
    throw new DatabaseError(friendlyMessage(err));
  } finally {
    if (session) await session.close();
  }
}

function friendlyMessage(err) {
  const code = err?.code;
  if (
    code === "ServiceUnavailable" ||
    code === "Neo.TransientError.General.MemoryPoolTimedOut"
  ) {
    return "Cannot reach the graph database. The CognoDB instance may be paused, offline or the URI may be wrong.";
  }
  if (
    code === "Neo.ClientError.Security.Unauthorized" ||
    code === "Neo.ClientError.Security.Forbidden"
  ) {
    return "Database authentication failed. Check COGNODB_USERNAME / COGNODB_PASSWORD.";
  }
  if (code) return `Database error (${code}).`;
  return err?.message || "Unexpected database error.";
}

/** Used by the /api/health endpoint and the seed script. */
export async function verifyConnectivity() {
  try {
    await getDriver().verifyConnectivity();
    return { connected: true };
  } catch (err) {
    return { connected: false, message: friendlyMessage(err) };
  }
}

export async function closeDriver() {
  if (driver) {
    await driver.close();
    driver = null;
  }
}
