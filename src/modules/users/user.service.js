
import { getDB } from "../../config/database.js";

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

export { getAllUsers };
