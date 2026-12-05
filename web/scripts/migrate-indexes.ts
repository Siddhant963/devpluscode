/**
 * One-off index migration (ADR-4). Run once per real database before deploying: `npm run migrate:indexes`.
 *
 * Responsibilities: connect to `MONGODB_URI` and run `syncIndexes()` for Event and Registration, which drops the old
 * non-partial {event,user} unique index and creates the new {event,email} and partial {event,user} ones.
 * Deliberately does NOT run in tests (they use an in-memory DB) and does not touch other collections.
 * Fails if existing rows already contain two registrations with the same event + email (fix the data, then rerun).
 */
import dns from "node:dns";
import mongoose from "mongoose";
import { Event } from "../src/models/Event";
import { Registration } from "../src/models/Registration";

// Some ISP/router resolvers refuse Atlas SRV lookups (querySrv ECONNREFUSED); use public DNS for this script.
dns.setServers(["8.8.8.8", "1.1.1.1"]);

async function main() {
  const { MONGODB_URI } = process.env;
  if (!MONGODB_URI) throw new Error("Set MONGODB_URI");
  await mongoose.connect(MONGODB_URI);
  for (const model of [Event, Registration]) {
    const dropped = await model.syncIndexes();
    console.log(`${model.modelName}: indexes synced (dropped: ${dropped.join(", ") || "none"})`);
  }
  await mongoose.disconnect();
}
main().catch((e) => { console.error(e.message); process.exit(1); });
