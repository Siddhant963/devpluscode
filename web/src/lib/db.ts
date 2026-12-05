/**
 * Cached MongoDB connection shared across requests and hot reloads.
 * Scope: does not define models.
 */
import dns from "node:dns";
import mongoose from "mongoose";
import { env } from "./env";
// Local dev only: some ISP/router resolvers refuse Atlas SRV lookups (querySrv ECONNREFUSED).
if (process.env.NODE_ENV !== "production") dns.setServers(["8.8.8.8", "1.1.1.1"]);

const g = globalThis as unknown as { _mongoose?: Promise<typeof mongoose> };
/**
 * Returns the shared Mongoose connection, creating it on first use (cached on globalThis to survive hot reloads).
 * Side effect: opens a MongoDB connection using MONGODB_URI. A failed attempt is not cached, so the next call retries.
 * @throws the underlying connection error (or env validation error) on failure.
 */
export function connectDB() {
  g._mongoose ??= mongoose.connect(env().MONGODB_URI, { bufferCommands: false }).catch((e) => {
    g._mongoose = undefined; // don't cache a failed connection; retry on the next request
    throw e;
  });
  return g._mongoose;
}
