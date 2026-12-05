/**
 * Acceptance checks for the one-off index migration entry point.
 * Verifies its configuration and scope without executing it against any database.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const packageJson = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as {
  scripts: Record<string, string>;
};
const migration = readFileSync(new URL("../scripts/migrate-indexes.ts", import.meta.url), "utf8");

describe("index migration entry point", () => {
  it("is exposed as an npm script", () => {
    expect(packageJson.scripts["migrate:indexes"]).toContain("scripts/migrate-indexes.ts");
  });

  it("requires the environment-configured MongoDB URI and syncs the intended models", () => {
    expect(migration).toMatch(/process\.env[\s\S]*MONGODB_URI/);
    expect(migration).toContain("mongoose.connect(MONGODB_URI)");
    expect(migration).toContain("for (const model of [Event, Registration])");
    expect(migration).toContain("model.syncIndexes()");
  });

  it("is never imported or executed by the in-memory test database helper", () => {
    const helper = readFileSync(new URL("./helpers/db.ts", import.meta.url), "utf8");
    expect(helper).toContain("MongoMemoryServer.create()");
    expect(helper).toContain("mongod.getUri()");
    expect(helper).not.toMatch(/process\.env/);
    expect(helper).not.toMatch(/from ["'][^"']*migrate-indexes/);
  });
});
