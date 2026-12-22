
import "dotenv/config";
import { MongoClient } from "mongodb";

const MONGODB_URI = process.env.MONGODB_URI;
const ADMIN_EMAIL = process.env.ADMIN_EMAIL?.trim().toLowerCase();

const createFirstAdmin = async () => {
  if (!MONGODB_URI) {
    throw new Error("MONGODB_URI is missing from .env");
  }

  if (!ADMIN_EMAIL) {
    throw new Error("ADMIN_EMAIL is missing from .env");
  }

  const client = new MongoClient(MONGODB_URI);

  try {
    await client.connect();

    console.log("MongoDB Connected!");

    const db = client.db();
    const usersCollection = db.collection("user");

    // Check whether an admin already exists
    const existingAdmin = await usersCollection.findOne({
      role: "admin",
    });

    if (existingAdmin) {
      console.log("An Admin already exists. Setup stopped.");
      return;
    }

    // Find the account using the provided email
    const user = await usersCollection.findOne({
      email: ADMIN_EMAIL,
    });

    if (!user) {
      console.log("User not found. Check the ADMIN_EMAIL.");
      return;
    }

    // Only a buyer can become the first admin
    if (user.role !== "buyer") {
      console.log("This account is not a buyer. Setup stopped.");
      return;
    }

    // Promote the buyer to admin
    const result = await usersCollection.updateOne(
      {
        _id: user._id,
        role: "buyer",
      },
      {
        $set: {
          role: "admin",
        },
      },
    );

    if (result.modifiedCount === 1) {
      console.log("First Admin created successfully!");
      console.log(`Admin Email: ${ADMIN_EMAIL}`);
    } else {
      console.log("Admin creation failed. No account was changed.");
    }
  } catch (error) {
    console.error("Admin Setup Error:", error);
  } finally {
    await client.close();
  }
};

createFirstAdmin();
