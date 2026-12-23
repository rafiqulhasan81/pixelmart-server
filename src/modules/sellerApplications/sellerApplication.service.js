
import { ObjectId } from "mongodb";
import { getDB, client } from "../../config/database.js";

// Buyer submits a seller application
const submitSellerApplication = async (user, applicationData) => {
  const db = getDB();
  const applicationsCollection = db.collection("sellerApplications");

  const existingApplication = await applicationsCollection.findOne({
    userId: user.id,
    status: "pending",
  });

  if (existingApplication) {
    throw new Error("You already have a pending seller application.");
  }

  const newApplication = {
    userId: user.id,
    name: user.name,
    email: user.email,
    experience: applicationData.experience,
    reason: applicationData.reason,
    status: "pending",
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const result = await applicationsCollection.insertOne(newApplication);

  return {
    ...newApplication,
    _id: result.insertedId,
  };
};

// Admin gets all seller applications
const getAllSellerApplications = async () => {
  const db = getDB();
  const applicationsCollection = db.collection("sellerApplications");

  return await applicationsCollection
    .find({})
    .sort({ createdAt: -1 })
    .toArray();
};

// Admin approves a seller application
const approveSellerApplication = async (applicationId) => {
  if (!ObjectId.isValid(applicationId)) {
    throw new Error("Invalid application ID.");
  }

  const db = getDB();
  const applicationsCollection = db.collection("sellerApplications");
  const usersCollection = db.collection("user");

  const session = client.startSession();

  try {
    let approvedApplication;

    await session.withTransaction(async () => {
      // Step 1: Find the pending application
      const application = await applicationsCollection.findOne(
        {
          _id: new ObjectId(applicationId),
          status: "pending",
        },
        { session }
      );

      if (!application) {
        throw new Error("Pending seller application not found.");
      }

      // Step 2: Find the buyer and change role to seller
      const userUpdate = await usersCollection.updateOne(
        {
          _id: new ObjectId(application.userId),
          role: "buyer",
        },
        {
          $set: {
            role: "seller",
            updatedAt: new Date(),
          },
        },
        { session }
      );

      if (userUpdate.matchedCount !== 1) {
        throw new Error("Buyer account not found or role has changed.");
      }

      // Step 3: Update application status
      const applicationUpdate = await applicationsCollection.updateOne(
        {
          _id: new ObjectId(applicationId),
          status: "pending",
        },
        {
          $set: {
            status: "approved",
            updatedAt: new Date(),
          },
        },
        { session }
      );

      if (applicationUpdate.modifiedCount !== 1) {
        throw new Error("Failed to approve seller application.");
      }

      // Step 4: Prepare approved application
      approvedApplication = {
        ...application,
        status: "approved",
        updatedAt: new Date(),
      };
    });

    return approvedApplication;
  } finally {
    await session.endSession();
  }
};

// Admin rejects a seller application
const rejectSellerApplication = async (applicationId) => {
  if (!ObjectId.isValid(applicationId)) {
    throw new Error("Invalid application ID.");
  }

  const db = getDB();
  const applicationsCollection = db.collection("sellerApplications");

  const result = await applicationsCollection.findOneAndUpdate(
    {
      _id: new ObjectId(applicationId),
      status: "pending",
    },
    {
      $set: {
        status: "rejected",
        updatedAt: new Date(),
      },
    },
    {
      returnDocument: "after",
    }
  );

  if (!result) {
    throw new Error("Pending seller application not found.");
  }

  return result;
};

export {
  submitSellerApplication,
  getAllSellerApplications,
  approveSellerApplication,
  rejectSellerApplication,
};
