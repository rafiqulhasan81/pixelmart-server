
import { randomUUID } from "crypto";
import path from "path";
import { ObjectId } from "mongodb";

import supabase from "../../config/supabase.js";
import env from "../../config/env.js";
import { getDB } from "../../config/database.js";

const uploadProductFile = async (file, sellerId, productId) => {
  // 1. Basic validation
  if (!file) {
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

  // 2. Find the seller's own product
  const db = getDB();
  const productsCollection = db.collection("products");

  const product = await productsCollection.findOne({
    _id: new ObjectId(productId),
    sellerId,
  });

  if (!product) {
    throw new Error("Product not found or you do not own this product.");
  }

  // 3. Create a private storage path
  const fileName = `${randomUUID()}${extension}`;
  const storagePath = `${sellerId}/${productId}/${fileName}`;

  // 4. Upload file to Supabase Private Storage
  const { error: uploadError } = await supabase.storage
    .from(env.SUPABASE_BUCKET_NAME)
    .upload(storagePath, file.buffer, {
      contentType: file.mimetype,
      upsert: false,
    });

  if (uploadError) {
    console.error("Supabase Upload Error:", uploadError);
    throw new Error("Failed to upload product file.");
  }

  // 5. Save file metadata in MongoDB
  const fileMetadata = {
    fileStoragePath: storagePath,
    originalFileName: path.basename(file.originalname),
    fileSize: file.size,
    mimeType: file.mimetype,
    fileUploadedAt: new Date(),
  };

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
    // Remove the newly uploaded file if database update fails
    await supabase.storage
      .from(env.SUPABASE_BUCKET_NAME)
      .remove([storagePath]);

    throw error;
  }

  // 6. Delete the previous file after successful update
  if (product.fileStoragePath) {
    const { error: deleteError } = await supabase.storage
      .from(env.SUPABASE_BUCKET_NAME)
      .remove([product.fileStoragePath]);

    if (deleteError) {
      console.error("Previous file cleanup failed:", deleteError);
    }
  }

  // Never return the private storage path to the frontend
  return {
    originalFileName: fileMetadata.originalFileName,
    fileSize: fileMetadata.fileSize,
    mimeType: fileMetadata.mimeType,
    fileUploadedAt: fileMetadata.fileUploadedAt,
  };
};

export { uploadProductFile };
