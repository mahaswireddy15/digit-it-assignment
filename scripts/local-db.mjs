// Runs a real PostgreSQL server for local development, with nothing to install.
// Production uses a hosted one.
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import EmbeddedPostgres from "embedded-postgres";

// Kept outside the project so OneDrive does not try to sync live database files.
// For a separate test database, set LOCAL_DB_DIR and LOCAL_DB_PORT.
const databaseDir = process.env.LOCAL_DB_DIR ?? join(homedir(), ".learning-analytics-pg");
const port = Number(process.env.LOCAL_DB_PORT ?? 5433);

const server = new EmbeddedPostgres({
  databaseDir,
  port,
  user: "postgres",
  password: "postgres", // local only: the server does not accept outside connections
  persistent: true,
  initdbFlags: ["--encoding=UTF8", "--locale=C"],
  onLog: () => {},
  onError: (message) => message && console.error(message),
});

if (!existsSync(join(databaseDir, "PG_VERSION"))) await server.initialise();
await server.start();
console.log(`Local database ready on port ${port} (data in ${databaseDir}). Press Ctrl+C to stop.`);

// embedded-postgres stops the server itself when this process is interrupted.
