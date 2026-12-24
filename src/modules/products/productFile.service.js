
import { randomUUID } from "crypto";
import path from "path";
import { ObjectId } from "mongodb";

import supabase from "../../config/supabase.js";
import env from "../../config/env.js";
import { getDB } from "../../config/database.js";

const uploadProductFile = async (file, sellerId, productId) => {
  // 1. Validate uploaded file
  if (!file || !file.buffer) {
    throw new Error("Product file is required.");
  }

  if (!ObjectId.isValid(productId)) {
    throw new Error("Invalid product ID.");
  }

  if (!ObjectId.isValid(sellerId)) {
    throw new Error("Invalid seller ID.");
  }

  const extension = path.extname(file.originalname).toLowerCase();

  const allowedExtensions = [".pdf", ".zip", ".docx", ".psd"];

  if (!allowedExtensions.includes(extension)) {
    throw new Error("Unsupported file format.");
  }

  if (file.size > 50 * 1024 * 1024) {
    throw new Error("File size cannot exceed 50 MB.");
  }

  // 2. Validate Supabase configuration
  if (
    !env.SUPABASE_URL ||
    !env.SUPABASE_SECRET_KEY ||
    !env.SUPABASE_BUCKET_NAME
  ) {
    console.error("Supabase configuration is incomplete.");

    throw new Error("Supabase storage configuration is missing.");
  }

  // 3. Find the seller's own product
  const db = getDB();
  const productsCollection = db.collection("products");

  const product = await productsCollection.findOne({
    _id: new ObjectId(productId),
    sellerId,
  });

  if (!product) {
    throw new Error(
      "Product not found or you do not own this product."
    );
  }

  // 4. Create a unique private storage path
  const fileName = `${randomUUID()}${extension}`;
  const storagePath = `${sellerId}/${productId}/${fileName}`;

  console.log("========== SUPABASE UPLOAD DEBUG ==========");
  console.log("Supabase URL configured:", Boolean(env.SUPABASE_URL));
  console.log("Secret Key configured:", Boolean(env.SUPABASE_SECRET_KEY));
  console.log("Bucket Name:", env.SUPABASE_BUCKET_NAME);
  console.log("Storage Path:", storagePath);
  console.log("Seller ID:", sellerId);
  console.log("Product ID:", productId);
  console.log("Original File:", file.originalname);
  console.log("File Size:", file.size);
  console.log("MIME Type:", file.mimetype);

  // 5. Upload file to Supabase Private Storage
  let uploadData;

  try {
    const { data, error } = await supabase.storage
      .from(env.SUPABASE_BUCKET_NAME)
      .upload(storagePath, file.buffer, {
        contentType: file.mimetype,
        upsert: false,
      });

    if (error) {
      console.error("SUPABASE ACTUAL ERROR:", {
        message: error.message,
        name: error.name,
        statusCode: error.statusCode,
        error: error.error,
      });

      throw new Error(
        error.message || "Supabase upload failed."
      );
    }

    uploadData = data;

    console.log("SUPABASE UPLOAD SUCCESS:", uploadData);
  } catch (error) {
    console.error("SUPABASE UPLOAD FAILED:", error);

    throw new Error(
      error.message || "Failed to upload product file."
    );
  }

  // 6. Prepare file metadata
  const fileMetadata = {
    fileStoragePath: storagePath,
    originalFileName: path.basename(file.originalname),
    fileSize: file.size,
    mimeType: file.mimetype,
    fileUploadedAt: new Date(),
  };

  // 7. Save metadata in MongoDB
  try {
    const updateResult = await productsCollection.updateOne(
      {
        _id: new ObjectId(productId),
        sellerId,
      },
      {
        $set: {
          ...fileMetadata,
          status: "pending",
          updatedAt: new Date(),
        },
      }
    );

    if (updateResult.matchedCount === 0) {
      throw new Error("Product could not be updated.");
    }
  } catch (error) {
    console.error("MongoDB File Metadata Error:", error);

    // Remove newly uploaded file if database update fails
    try {
      const { error: removeError } = await supabase.storage
        .from(env.SUPABASE_BUCKET_NAME)
        .remove([storagePath]);

      if (removeError) {
        console.error("Supabase Cleanup Error:", removeError);
      }
    } catch (cleanupError) {
      console.error("Supabase Cleanup Failed:", cleanupError);
    }

    throw error;
  }

  // 8. Delete previous file after successful upload
  if (product.fileStoragePath) {
    try {
      const { error: deleteError } = await supabase.storage
        .from(env.SUPABASE_BUCKET_NAME)
        .remove([product.fileStoragePath]);

      if (deleteError) {
        console.error("Previous File Cleanup Error:", deleteError);
      }
    } catch (cleanupError) {
      console.error("Previous File Cleanup Failed:", cleanupError);
    }
  }

  console.log("PRODUCT FILE SAVED SUCCESSFULLY");
  console.log("==========================================");

  // 9. Return safe metadata only
  return {
    originalFileName: fileMetadata.originalFileName,
    fileSize: fileMetadata.fileSize,
    mimeType: fileMetadata.mimeType,
    fileUploadedAt: fileMetadata.fileUploadedAt,
  };
};

export { uploadProductFile };
