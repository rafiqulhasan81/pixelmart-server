
import { ObjectId } from "mongodb";
import { getDB } from "../../config/database.js";

const getProductDetails = async (productId) => {
  const productsCollection = getDB().collection("products");

  if (!ObjectId.isValid(productId)) {
    throw new Error("Invalid product ID.");
  }

  const product = await productsCollection.findOne(
    {
      _id: new ObjectId(productId),
      status: "approved",
    },
    {
      projection: {
        // Basic Information
        title: 1,
        category: 1,
        shortDescription: 1,
        fullDescription: 1,
        description: 1,

        // Images
        imageUrl: 1,
        previewImages: 1,
        previewUrl: 1,

        // Pricing
        price: 1,
        discountPrice: 1,

        // Product Details
        features: 1,
        tags: 1,

        // Seller Information
        sellerId: 1,
        sellerName: 1,

        // Marketplace Statistics
        averageRating: 1,
        reviewCount: 1,
        totalSales: 1,

        // Product Status & Dates
        status: 1,
        createdAt: 1,
        updatedAt: 1,
      },
    }
  );

  if (!product) {
    throw new Error("Product not found.");
  }

  return {
    ...product,

    // Backward compatibility for older products
    shortDescription:
      product.shortDescription || product.description || "",

    fullDescription:
      product.fullDescription || product.description || "",

    previewImages: product.previewImages || [],
    features: product.features || [],
    tags: product.tags || [],

    discountPrice:
      product.discountPrice ?? null,

    averageRating:
      product.averageRating ?? 0,

    reviewCount:
      product.reviewCount ?? 0,

    totalSales:
      product.totalSales ?? 0,
  };
};

export { getProductDetails };
