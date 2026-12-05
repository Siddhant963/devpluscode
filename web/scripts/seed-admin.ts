/**
 * One-off CLI that creates the first admin user from SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD.
 * Scope: Idempotent bootstrap only; does not manage users afterwards.
 */
import dns from "node:dns";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { User } from "../src/models/User";

// Some ISP/router resolvers refuse Atlas SRV lookups (querySrv ECONNREFUSED); use public DNS for this script.
dns.setServers(["8.8.8.8", "1.1.1.1"]);

async function main() {
  const { MONGODB_URI, SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD } = process.env;
  if (!MONGODB_URI || !SEED_ADMIN_EMAIL || !SEED_ADMIN_PASSWORD) throw new Error("Set MONGODB_URI, SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD");
  if (SEED_ADMIN_PASSWORD.length < 12) throw new Error("SEED_ADMIN_PASSWORD must be at least 12 chars");
  await mongoose.connect(MONGODB_URI);
  const email = SEED_ADMIN_EMAIL.toLowerCase();
  await User.updateOne({ email }, {
    $set: { role: "super_admin", status: "active", emailVerified: true },
    $setOnInsert: { name: "Super Admin", passwordHash: await bcrypt.hash(SEED_ADMIN_PASSWORD, 12) },
  }, { upsert: true });
  console.log(`Super admin ready: ${email}`);
  await mongoose.disconnect();
}
main().catch((e) => { console.error(e.message); process.exit(1); });
