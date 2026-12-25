
import { randomUUID } from "crypto";
import path from "path";
import { ObjectId } from "mongodb";

import supabase from "../../config/supabase.js";
import env from "../../config/env.js";
import { getDB } from "../../config/database.js";

const uploadProductImages = async (files, sellerId, productId) => {
  // 1. Validate uploaded images
  if (!files || files.length === 0) {
    throw new Error("At least one product image is required.");
  }

  if (!ObjectId.isValid(productId)) {
    throw new Error("Invalid product ID.");
  }

  if (!ObjectId.isValid(sellerId)) {
    throw new Error("Invalid seller ID.");
  }

  if (files.length > 6) {
    throw new Error("You can upload a maximum of 6 images.");
  }

  // 2. Validate image types and sizes
  const allowedTypes = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
  };

  for (const file of files) {
    const extension = path.extname(file.originalname).toLowerCase();

    if (!file.buffer || !allowedTypes[extension]) {
      throw new Error("Unsupported image format.");
    }

    if (file.mimetype !== allowedTypes[extension]) {
      throw new Error("Invalid image MIME type.");
    }

    if (file.size <= 0 || file.size > 5 * 1024 * 1024) {
      throw new Error("Each image must be between 1 byte and 5 MB.");
    }
  }

  // 3. Validate Supabase configuration
  if (
    !env.SUPABASE_URL ||
    !env.SUPABASE_SECRET_KEY ||
    !env.SUPABASE_IMAGE_BUCKET_NAME
  ) {
    throw new Error("Supabase image storage configuration is missing.");
  }

  // 4. Find seller's own product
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

  // 5. Upload images to Supabase
  const uploadedImages = [];

  try {
    for (const file of files) {
      const extension = path.extname(file.originalname).toLowerCase();

      const fileName = `${randomUUID()}${extension}`;
      const storagePath = `${sellerId}/${productId}/${fileName}`;

      const { error } = await supabase.storage
        .from(env.SUPABASE_IMAGE_BUCKET_NAME)
        .upload(storagePath, file.buffer, {
          contentType: file.mimetype,
          upsert: false,
        });

      if (error) {
        throw new Error(error.message || "Image upload failed.");
      }

      const { data } = supabase.storage
        .from(env.SUPABASE_IMAGE_BUCKET_NAME)
        .getPublicUrl(storagePath);

      uploadedImages.push({
        url: data.publicUrl,
        storagePath,
      });
    }

    // 6. Prepare image URLs
    const imageUrl = uploadedImages[0].url;

    const previewImages = uploadedImages
      .slice(1)
      .map((image) => image.url);

    // 7. Save image URLs in MongoDB
    const updateResult = await productsCollection.updateOne(
      {
        _id: new ObjectId(productId),
        sellerId,
      },
      {
        $set: {
          imageUrl,
          previewImages,
          status: "pending",
          rejectionReason: "",
          updatedAt: new Date(),
        },
      }
    );

    if (updateResult.matchedCount === 0) {
      throw new Error("Product images could not be saved.");
    }
  } catch (error) {
    // 8. Cleanup new images if upload or database update fails
    const uploadedPaths = uploadedImages.map(
      (image) => image.storagePath
    );

    if (uploadedPaths.length > 0) {
      try {
        const { error: cleanupError } = await supabase.storage
          .from(env.SUPABASE_IMAGE_BUCKET_NAME)
          .remove(uploadedPaths);

        if (cleanupError) {
          console.error("New Image Cleanup Error:", cleanupError);
        }
      } catch (cleanupError) {
        console.error("New Image Cleanup Error:", cleanupError);
      }
    }

    throw error;
  }

  // 9. Delete previous images after successful database update
  const oldImageUrls = [
    product.imageUrl,
    ...(product.previewImages || []),
  ].filter(Boolean);

  const oldStoragePaths = oldImageUrls
    .map((url) => {
      try {
        const marker = `/${env.SUPABASE_IMAGE_BUCKET_NAME}/`;

        if (!url.includes(marker)) {
          return null;
        }

        return decodeURIComponent(
          url.split(marker)[1].split("?")[0]
        );
      } catch {
        return null;
      }
    })
    .filter(Boolean);

  if (oldStoragePaths.length > 0) {
    try {
      const { error: deleteError } = await supabase.storage
        .from(env.SUPABASE_IMAGE_BUCKET_NAME)
        .remove(oldStoragePaths);

      if (deleteError) {
        console.error("Previous Image Cleanup Error:", deleteError);
      }
    } catch (error) {
      console.error("Previous Image Cleanup Error:", error);
    }
  }

  // 10. Return uploaded image URLs
  return {
    imageUrl: uploadedImages[0].url,
    previewImages: uploadedImages.slice(1).map((image) => image.url),
  };
};

export { uploadProductImages };
