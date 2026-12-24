
import { ObjectId } from "mongodb";
import { getDB } from "../../config/database.js";

import supabase from "../../config/supabase.js";
import env from "../../config/env.js";

// Create Order
const createOrder = async (buyer, productId) => {
  if (!ObjectId.isValid(productId)) {
    throw new Error("Invalid product ID.");
  }

  const db = getDB();

  const product = await db.collection("products").findOne({
    _id: new ObjectId(productId),
    status: "approved",
  });

  if (!product) {
    throw new Error("Product not found or unavailable.");
  }

  if (product.sellerId === buyer.id) {
    throw new Error("You cannot purchase your own product.");
  }

  const existingOrder = await db.collection("orders").findOne({
    buyerId: buyer.id,
    productId: product._id.toString(),
    paymentStatus: "paid",
  });

  if (existingOrder) {
    throw new Error("You have already purchased this product.");
  }

  const price = Number(product.price);

  if (!Number.isFinite(price) || price <= 0) {
    throw new Error("Invalid product price.");
  }

  const commission = Number((price * 0.10).toFixed(2));
  const sellerEarning = Number((price - commission).toFixed(2));

  const newOrder = {
    buyerId: buyer.id,
    buyerName: buyer.name,
    productId: product._id.toString(),
    productTitle: product.title,
    sellerId: product.sellerId,
    sellerName: product.sellerName,

    price,
    commission,
    sellerEarning,

    currency: "USD",
    status: "pending",
    paymentStatus: "unpaid",
    paymentMethod: null,
    transactionId: null,

    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const result = await db.collection("orders").insertOne(newOrder);

  return {
    ...newOrder,
    _id: result.insertedId,
  };
};

// Get Buyer's Purchase History
const getMyPurchases = async (buyerId) => {
  const db = getDB();

  // Find only this buyer's orders
  const orders = await db
    .collection("orders")
    .find({ buyerId })
    .sort({ createdAt: -1 })
    .toArray();

  if (orders.length === 0) {
    return [];
  }

  // Collect valid product IDs
  const productIds = orders
    .map((order) => order.productId)
    .filter((id) => ObjectId.isValid(id))
    .map((id) => new ObjectId(id));

  // Find products without exposing private file paths
  const products = await db
    .collection("products")
    .find({
      _id: { $in: productIds },
    })
    .project({
      status: 1,
      fileStoragePath: 1,
    })
    .toArray();

  const productMap = new Map(
    products.map((product) => [
      product._id.toString(),
      product,
    ])
  );

  // Return safe purchase information
  return orders.map((order) => {
    const product = productMap.get(order.productId);

    const canDownload =
      order.paymentStatus === "paid" &&
      order.status === "completed" &&
      product?.status === "approved" &&
      Boolean(product?.fileStoragePath);

    return {
      _id: order._id.toString(),
      productId: order.productId,
      productTitle: order.productTitle,
      sellerName: order.sellerName,
      price: order.price,
      currency: order.currency,
      status: order.status,
      paymentStatus: order.paymentStatus,
      paymentMethod: order.paymentMethod,
      transactionId: order.transactionId,
      createdAt: order.createdAt,
      canDownload,
    };
  });
};

// Create Secure Download Link
const createSecureDownloadLink = async (buyerId, orderId) => {
  // 1. Validate Order ID
  if (!ObjectId.isValid(orderId)) {
    throw new Error("Invalid order ID.");
  }

  const db = getDB();

  // 2. Find the buyer's own paid order
  const order = await db.collection("orders").findOne({
    _id: new ObjectId(orderId),
    buyerId,
    paymentStatus: "paid",
    status: "completed",
  });

  if (!order) {
    throw new Error(
      "Order not found or payment has not been completed."
    );
  }

  // 3. Find the purchased product
  const product = await db.collection("products").findOne({
    _id: new ObjectId(order.productId),
    status: "approved",
  });

  if (!product) {
    throw new Error("Product is unavailable.");
  }

  // 4. Check private storage path
  if (!product.fileStoragePath) {
    throw new Error("Product file is not available yet.");
  }

  // 5. Generate a temporary signed download URL
  const { data, error } = await supabase.storage
    .from(env.SUPABASE_BUCKET_NAME)
    .createSignedUrl(
      product.fileStoragePath,
      60,
      {
        download: product.originalFileName || true,
      }
    );

  if (error || !data?.signedUrl) {
    console.error("Supabase Download Error:", error);
    throw new Error("Could not generate download link.");
  }

  // 6. Return temporary download link
  return {
    downloadUrl: data.signedUrl,
    fileName: product.originalFileName,
    expiresIn: 60,
  };
};

export {
  createOrder,
  getMyPurchases,
  createSecureDownloadLink,
};
