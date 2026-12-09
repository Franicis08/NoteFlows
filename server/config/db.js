import dns from "node:dns";
import mongoose from "mongoose";

export default async function connectDB() {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error("MONGO_URI is missing in server/.env");

  // "querySrv EBADRESP / ECONNREFUSED" means your PC's DNS cannot resolve the
  // mongodb+srv:// address. Use public DNS servers just for this lookup.
  if (uri.startsWith("mongodb+srv://")) {
    dns.setServers(["8.8.8.8", "1.1.1.1"]);
  }

  const connection = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 15000,
  });
  console.log(`MongoDB connected: ${connection.connection.host}`);
}
