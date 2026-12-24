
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

  const allowedFileTypes = {
    ".pdf": "pdf",
    ".zip": "zip",
    ".docx": "docx",
    ".psd": "psd",
  };

  if (!allowedFileTypes[extension]) {
    throw new Error("Unsupported file format.");
  }

  if (file.size > 50 * 1024 * 1024) {
    throw new Error("File size cannot exceed 50 MB.");
  }

  if (file.size <= 0) {
    throw new Error("Uploaded file is empty.");
  }

  // 2. Validate Supabase configuration
  if (
    !env.SUPABASE_URL ||
    !env.SUPABASE_SECRET_KEY ||
    !env.SUPABASE_BUCKET_NAME
  ) {
    throw new Error("Supabase storage configuration is missing.");
  }

  // 3. Find seller's own product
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

  // 4. Create unique private storage path
  const fileName = `${randomUUID()}${extension}`;
  const storagePath = `${sellerId}/${productId}/${fileName}`;

  const fileType = allowedFileTypes[extension];

  // 5. Upload to Supabase Private Storage
  try {
    const { data, error } = await supabase.storage
      .from(env.SUPABASE_BUCKET_NAME)
      .upload(storagePath, file.buffer, {
        contentType: file.mimetype,
        upsert: false,
      });

    if (error) {
      console.error("Supabase Upload Error:", error);
      throw new Error(error.message || "Supabase upload failed.");
    }

    console.log("Supabase Upload Successful:", data);
  } catch (error) {
    console.error("Product File Upload Failed:", error);
    throw error;
  }

  // 6. Prepare file metadata
  const fileMetadata = {
    fileStoragePath: storagePath,
    originalFileName: path.basename(file.originalname),
    fileType,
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
          rejectionReason: "",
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

  // 9. Return safe metadata only
  return {
    originalFileName: fileMetadata.originalFileName,
    fileType: fileMetadata.fileType,
    fileSize: fileMetadata.fileSize,
    mimeType: fileMetadata.mimeType,
    fileUploadedAt: fileMetadata.fileUploadedAt,
  };
};

export { uploadProductFile };
