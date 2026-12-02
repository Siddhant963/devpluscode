import mongoose from "mongoose";
import { env } from "./env";
const g = globalThis as unknown as { _mongoose?: Promise<typeof mongoose> };
export function connectDB() {
  g._mongoose ??= mongoose.connect(env().MONGODB_URI, { bufferCommands: false });
  return g._mongoose;
}
