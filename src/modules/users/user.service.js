
import { randomUUID } from "crypto";
import path from "path";
import { ObjectId } from "mongodb";
import { getDB } from "../../config/database.js";
import supabase from "../../config/supabase.js";
import env from "../../config/env.js";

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

const avatarTypes = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

const getAvatarStoragePath = (url) => {
  if (typeof url !== "string" || !url) {
    return null;
  }

  try {
    const marker = `/${env.SUPABASE_IMAGE_BUCKET_NAME}/`;

    if (!url.includes(marker)) {
      return null;
    }

    return decodeURIComponent(url.split(marker)[1].split("?")[0]);
  } catch {
    return null;
  }
};

// Update Own Profile Picture (Admin / Buyer / Seller)
const updateMyAvatar = async (userId, file) => {
  if (!ObjectId.isValid(userId)) {
    throw new Error("Invalid user ID.");
  }

  if (!file || !file.buffer || file.size <= 0) {
    throw new Error("Profile picture is required.");
  }

  const extension = path.extname(file.originalname || "").toLowerCase();
  const expectedMimeType = avatarTypes[extension];

  if (!expectedMimeType) {
    throw new Error(
      "Only JPG, JPEG, PNG and WebP images are allowed."
    );
  }

  if (file.mimetype !== expectedMimeType) {
    throw new Error("Invalid image MIME type.");
  }

  if (file.size > 5 * 1024 * 1024) {
    throw new Error("Profile picture must be 5 MB or smaller.");
  }

  if (
    !env.SUPABASE_URL ||
    !env.SUPABASE_SECRET_KEY ||
    !env.SUPABASE_IMAGE_BUCKET_NAME
  ) {
    throw new Error("Supabase image storage configuration is missing.");
  }

  const db = getDB();
  const usersCollection = db.collection("user");
  const user = await usersCollection.findOne(
    { _id: new ObjectId(userId) },
    { projection: { image: 1 } }
  );

  if (!user) {
    throw new Error("User not found.");
  }

  const fileName = `${randomUUID()}${extension}`;
  const storagePath = `avatars/${userId}/${fileName}`;

  const { error: uploadError } = await supabase.storage
    .from(env.SUPABASE_IMAGE_BUCKET_NAME)
    .upload(storagePath, file.buffer, {
      contentType: file.mimetype,
      upsert: false,
    });

  if (uploadError) {
    console.error("Avatar Upload Error:", uploadError);
    throw new Error("Profile picture upload failed.");
  }

  const { data } = supabase.storage
    .from(env.SUPABASE_IMAGE_BUCKET_NAME)
    .getPublicUrl(storagePath);

  const imageUrl = data.publicUrl;

  try {
    const updateResult = await usersCollection.updateOne(
      { _id: new ObjectId(userId) },
      {
        $set: {
          image: imageUrl,
          updatedAt: new Date(),
        },
      }
    );

    if (updateResult.matchedCount === 0) {
      throw new Error("User not found.");
    }
  } catch (error) {
    try {
      await supabase.storage
        .from(env.SUPABASE_IMAGE_BUCKET_NAME)
        .remove([storagePath]);
    } catch (cleanupError) {
      console.error("New Avatar Cleanup Error:", cleanupError);
    }

    throw error;
  }

  // Delete the previous avatar only if it was stored in our own avatars folder.
  const oldStoragePath = getAvatarStoragePath(user.image);

  if (
    oldStoragePath &&
    oldStoragePath.startsWith(`avatars/${userId}/`) &&
    oldStoragePath !== storagePath
  ) {
    try {
      const { error: deleteError } = await supabase.storage
        .from(env.SUPABASE_IMAGE_BUCKET_NAME)
        .remove([oldStoragePath]);

      if (deleteError) {
        console.error("Previous Avatar Cleanup Error:", deleteError);
      }
    } catch (error) {
      console.error("Previous Avatar Cleanup Error:", error);
    }
  }

  return { image: imageUrl };
};

export { getAllUsers, updateMyProfile, updateMyAvatar };
