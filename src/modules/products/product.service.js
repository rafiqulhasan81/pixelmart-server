
import { ObjectId } from "mongodb";
import { getDB } from "../../config/database.js";

// ==========================================
// SELLER PRODUCT SERVICES
// ==========================================

// Create a new product
const createProduct = async (seller, productData) => {
  const db = getDB();
  const productsCollection = db.collection("products");

  const newProduct = {
    title: productData.title.trim(),
    description: productData.description.trim(),
    price: Number(productData.price),
    category: productData.category.trim(),
    imageUrl: productData.imageUrl || "",
    fileUrl: productData.fileUrl || "",

    sellerId: seller.id,
    sellerName: seller.name,

    status: "pending",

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
    "price",
    "category",
    "imageUrl",
    "fileUrl",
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

  if (updateData.title !== undefined) {
    updateData.title = updateData.title.trim();
  }

  if (updateData.description !== undefined) {
    updateData.description = updateData.description.trim();
  }

  if (updateData.category !== undefined) {
    updateData.category = updateData.category.trim();
  }

  if (updateData.price !== undefined) {
    updateData.price = Number(updateData.price);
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

// Delete seller's own product
const deleteProduct = async (productId, sellerId) => {
  const db = getDB();
  const productsCollection = db.collection("products");

  const result = await productsCollection.deleteOne({
    _id: productId,
    sellerId,
  });

  if (result.deletedCount === 0) {
    throw new Error("Product not found or you are not the owner.");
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
