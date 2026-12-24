
import { MongoClient } from "mongodb";
import env from "./env.js";

export const client = new MongoClient(env.MONGODB_URI);

let db;

const connectDB = async () => {
  try {
    await client.connect();

    db = client.db();

    // একই Buyer একই Product-এ একটির বেশি Review দিতে পারবেন না
    await db.collection("reviews").createIndex(
      {
        buyerId: 1,
        productId: 1,
      },
      {
        unique: true,
        name: "unique_buyer_product_review",
      }
    );

    console.log("MongoDB Connected Successfully!");
    console.log("Review Unique Index Created Successfully!");

    return db;
  } catch (error) {
    console.error("MongoDB Connection Failed:", error);
    throw error;
  }
};

export const getDB = () => {
  if (!db) {
    throw new Error("Database is not connected!");
  }

  return db;
};

export default connectDB;
