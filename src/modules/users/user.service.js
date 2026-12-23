
import { ObjectId } from "mongodb";
import { getDB } from "../../config/database.js";

// Get All Users (Admin)
const getAllUsers = async () => {
  const db = getDB();

  const usersCollection = db.collection("user");

  const users = await usersCollection
    .find(
      {},
      {
        projection: {
          password: 0,
          emailVerified: 0,
        },
      }
    )
    .sort({ createdAt: -1 })
    .toArray();

  return users;
};

// Update Own Profile (Buyer)
const updateMyProfile = async (userId, profileData) => {
  if (!ObjectId.isValid(userId)) {
    throw new Error("Invalid user ID.");
  }

  const db = getDB();
  const usersCollection = db.collection("user");

  const { phone, city, address } = profileData;

  const updateResult = await usersCollection.updateOne(
    {
      _id: new ObjectId(userId),
    },
    {
      $set: {
        phone,
        city,
        address,
        updatedAt: new Date(),
      },
    }
  );

  if (updateResult.matchedCount === 0) {
    throw new Error("User not found.");
  }

  return {
    phone,
    city,
    address,
  };
};

export { getAllUsers, updateMyProfile };
