/**
 * Test helper: an in-memory MongoDB with the real model indexes built.
 *
 * Responsibilities: start/stop mongodb-memory-server, connect mongoose to it and `syncIndexes()` every model, so
 * unique-index behaviour is tested for real. Deliberately never reads MONGODB_URI, so tests cannot touch a real DB.
 */
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { Event } from "../../src/models/Event";
import { Registration } from "../../src/models/Registration";

let mongod: MongoMemoryServer | undefined;

/** Starts the in-memory server, connects mongoose and syncs indexes. Call from `beforeAll` (allow a long timeout). */
export async function startTestDb(): Promise<void> {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  await Promise.all([Event.syncIndexes(), Registration.syncIndexes()]);
}

/** Disconnects and stops the in-memory server. Call from `afterAll`. */
export async function stopTestDb(): Promise<void> {
  await mongoose.disconnect();
  await mongod?.stop();
  mongod = undefined;
}
