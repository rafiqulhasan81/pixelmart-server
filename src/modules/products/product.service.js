
import { ObjectId } from "mongodb";
import { getDB } from "../../config/database.js";

// ==========================================
// PRODUCT DATA HELPERS
// ==========================================

const normalizeTags = (tags) => {
  if (!Array.isArray(tags)) return [];

  return [
    ...new Set(
      tags
        .filter((tag) => typeof tag === "string")
        .map((tag) => tag.trim())
        .filter(Boolean)
    ),
  ];
};

const normalizeImages = (images) => {
  if (!Array.isArray(images)) return [];

  return images
    .filter((image) => typeof image === "string")
    .map((image) => image.trim())
    .filter(Boolean);
};

// ==========================================
// SELLER PRODUCT SERVICES
// ==========================================

// Create a new product
const createProduct = async (seller, productData) => {
  const db = getDB();
  const productsCollection = db.collection("products");

  const description = productData.description?.trim() || "";

  const newProduct = {
    // Basic information
    title: productData.title.trim(),
    category: productData.category.trim(),

    shortDescription:
      productData.shortDescription?.trim() || description,

    fullDescription:
      productData.fullDescription?.trim() || description,

    // Keep description for backward compatibility
    description,

    // Images
    imageUrl: productData.imageUrl?.trim() || "",
    previewImages: normalizeImages(productData.previewImages),
    previewUrl: productData.previewUrl?.trim() || "",

    // Pricing
    price: Number(productData.price),
    discountPrice:
      productData.discountPrice !== undefined &&
      productData.discountPrice !== "" &&
      productData.discountPrice !== null
        ? Number(productData.discountPrice)
        : null,

    // Product details
    features: normalizeTags(productData.features),
    tags: normalizeTags(productData.tags),

    // Digital file information
    fileUrl: productData.fileUrl || "",
    fileType: productData.fileType || "",
    fileSize: Number(productData.fileSize) || 0,

    // Seller information
    sellerId: seller.id,
    sellerName: seller.name,

    // Marketplace statistics
    totalSales: 0,
    averageRating: 0,
    reviewCount: 0,

    // Admin approval
    status: "pending",
    rejectionReason: "",

    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const result = await productsCollection.insertOne(newProduct);

  return {
    ...newProduct,
    _id: result.insertedId,
  };
};

// Get all products belonging to the logged-in seller
const getSellerProducts = async (sellerId) => {
  const db = getDB();
  const productsCollection = db.collection("products");

  return await productsCollection
    .find({ sellerId })
    .sort({ createdAt: -1 })
    .toArray();
};

// Update seller's own product
const updateProduct = async (productId, sellerId, productData) => {
  const db = getDB();
  const productsCollection = db.collection("products");

  const allowedFields = [
    "title",
    "description",
    "shortDescription",
    "fullDescription",
    "price",
    "discountPrice",
    "category",
    "imageUrl",
    "previewImages",
    "previewUrl",
    "features",
    "tags",
  ];

  const updateData = {};

  for (const field of allowedFields) {
    if (productData[field] !== undefined) {
      updateData[field] = productData[field];
    }
  }

  if (Object.keys(updateData).length === 0) {
    throw new Error("No valid product information provided.");
  }

  // Clean text fields
  const textFields = [
    "title",
    "description",
    "shortDescription",
    "fullDescription",
    "category",
    "imageUrl",
    "previewUrl",
  ];

  for (const field of textFields) {
    if (updateData[field] !== undefined) {
      updateData[field] = updateData[field].trim();
    }
  }

  // Validate and convert prices
  if (updateData.price !== undefined) {
    updateData.price = Number(updateData.price);

    if (!Number.isFinite(updateData.price) || updateData.price <= 0) {
      throw new Error("Please provide a valid product price.");
    }
  }

  if (updateData.discountPrice !== undefined) {
    if (
      updateData.discountPrice === "" ||
      updateData.discountPrice === null
    ) {
      updateData.discountPrice = null;
    } else {
      updateData.discountPrice = Number(updateData.discountPrice);

      if (
        !Number.isFinite(updateData.discountPrice) ||
        updateData.discountPrice < 0
      ) {
        throw new Error("Please provide a valid discount price.");
      }

      const regularPrice =
        updateData.price ??
        (
          await productsCollection.findOne({
            _id: productId,
            sellerId,
          })
        )?.price;

      if (
        regularPrice !== undefined &&
        updateData.discountPrice > regularPrice
      ) {
        throw new Error(
          "Discount price cannot be greater than regular price."
        );
      }
    }
  }

  if (updateData.previewImages !== undefined) {
    updateData.previewImages = normalizeImages(
      updateData.previewImages
    );
  }

  if (updateData.features !== undefined) {
    updateData.features = normalizeTags(updateData.features);
  }

  if (updateData.tags !== undefined) {
    updateData.tags = normalizeTags(updateData.tags);
  }

  const result = await productsCollection.updateOne(
    {
      _id: productId,
      sellerId,
    },
    {
      $set: {
        ...updateData,
        status: "pending",
        rejectionReason: "",
        updatedAt: new Date(),
      },
    }
  );

  if (result.matchedCount === 0) {
    throw new Error("Product not found or you are not the owner.");
  }

  return await productsCollection.findOne({
    _id: productId,
    sellerId,
  });
};

// Delete seller's own product safely
const deleteProduct = async (productId, sellerId) => {
  const db = getDB();
  const productsCollection = db.collection("products");
  const ordersCollection = db.collection("orders");

  const product = await productsCollection.findOne({
    _id: productId,
    sellerId,
  });

  if (!product) {
    throw new Error("Product not found or you are not the owner.");
  }

  const paidOrder = await ordersCollection.findOne({
    productId: productId.toString(),
    paymentStatus: "paid",
  });

  if (paidOrder) {
    const error = new Error(
      "This product cannot be deleted because it has an existing paid order."
    );

    error.statusCode = 409;
    throw error;
  }

  const result = await productsCollection.deleteOne({
    _id: productId,
    sellerId,
  });

  if (result.deletedCount === 0) {
    throw new Error("Product could not be deleted.");
  }

  return {
    message: "Product deleted successfully.",
  };
};

// ==========================================
// ADMIN PRODUCT SERVICES
// ==========================================

// Admin gets all products
const getAllProductsForAdmin = async () => {
  const db = getDB();
  const productsCollection = db.collection("products");

  return await productsCollection
    .find({})
    .sort({ createdAt: -1 })
    .toArray();
};

// Admin approves a pending product
const approveProduct = async (productId) => {
  const db = getDB();
  const productsCollection = db.collection("products");

  const result = await productsCollection.updateOne(
    {
      _id: new ObjectId(productId),
      status: "pending",
    },
    {
      $set: {
        status: "approved",
        rejectionReason: "",
        updatedAt: new Date(),
      },
    }
  );

  if (result.matchedCount === 0) {
    throw new Error("Pending product not found.");
  }

  return await productsCollection.findOne({
    _id: new ObjectId(productId),
  });
};

// Admin rejects a pending product
const rejectProduct = async (productId) => {
  const db = getDB();
  const productsCollection = db.collection("products");

  const result = await productsCollection.updateOne(
    {
      _id: new ObjectId(productId),
      status: "pending",
    },
    {
      $set: {
        status: "rejected",
        updatedAt: new Date(),
      },
    }
  );

  if (result.matchedCount === 0) {
    throw new Error("Pending product not found.");
  }

  return await productsCollection.findOne({
    _id: new ObjectId(productId),
  });
};

// ==========================================
// EXPORT SERVICES
// ==========================================

export {
  createProduct,
  getSellerProducts,
  updateProduct,
  deleteProduct,
  getAllProductsForAdmin,
  approveProduct,
  rejectProduct,
};
