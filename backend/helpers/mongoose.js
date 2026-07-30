import mongoose from "mongoose";

const { MONGODB_URI, DB_NAME } = process.env;

let connecting;

/** Connect once (singleton). Call this before starting the server. */
export async function connectMongo() {
  if (!MONGODB_URI) throw new Error("MONGODB_URI not set");

  // 1=connected
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  if (connecting) return connecting;

  mongoose.set("strictQuery", true);

  connecting = mongoose
    .connect(MONGODB_URI, {
      dbName: DB_NAME,
      autoIndex: true,
      serverSelectionTimeoutMS: 5000,
    })
    .then((conn) => {
      console.log("Mongoose connected:", conn.connection.name);
      return conn.connection;
    })
    .catch((err) => {
      connecting = null;
      console.error("Mongoose connection error:", err.message);
      throw err;
    });

  return connecting;
}

export async function disconnectMongo() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    console.log("🛑 Mongoose disconnected");
  }
}

// For proper shutdown after use hehe
process.on("SIGINT", async () => {
  await disconnectMongo();
  process.exit(0);
});
