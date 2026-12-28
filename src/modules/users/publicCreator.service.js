
import { ObjectId } from "mongodb";
import { getDB } from "../../config/database.js";

// Get public featured creators
const getFeaturedCreators = async () => {
  const db = getDB();

  const usersCollection = db.collection("user");
  const productsCollection = db.collection("products");

  // Get all approved sellers
  const sellers = await usersCollection
    .find(
      { role: "seller" },
      {
        projection: {
          name: 1,
          image: 1,
        },
      }
    )
    .toArray();

  if (sellers.length === 0) {
    return [];
  }

  // Get approved product statistics for each seller
  const creatorIds = sellers.map((seller) => seller._id.toString());

  const productStats = await productsCollection
    .aggregate([
      {
        $match: {
          sellerId: { $in: creatorIds },
          status: "approved",
        },
      },
      {
        $group: {
          _id: "$sellerId",
          publishedProducts: { $sum: 1 },
          totalRating: { $sum: "$averageRating" },
          totalReviews: { $sum: "$reviewCount" },
        },
      },
    ])
    .toArray();

  const statsMap = new Map(
    productStats.map((item) => [item._id, item])
  );

  return sellers
    .map((seller) => {
      const stats = statsMap.get(seller._id.toString());

      return {
        id: seller._id.toString(),
        name: seller.name,
        avatar: seller.image || "",
        publishedProducts: stats?.publishedProducts || 0,
        rating:
          stats?.publishedProducts > 0
            ? Number(
                (
                  stats.totalRating / stats.publishedProducts
                ).toFixed(1)
              )
            : 0,
      };
    })
    .filter((creator) => creator.publishedProducts > 0)
    .sort(
      (a, b) => b.publishedProducts - a.publishedProducts
    )
    .slice(0, 4);
};

// Get a public creator profile with their approved products
const getCreatorProfile = async (creatorId) => {
  if (!ObjectId.isValid(creatorId)) {
    throw new Error("Invalid creator ID.");
  }

  const db = getDB();
  const usersCollection = db.collection("user");
  const productsCollection = db.collection("products");

  const creator = await usersCollection.findOne(
    {
      _id: new ObjectId(creatorId),
      role: "seller",
    },
    {
      projection: {
        name: 1,
        image: 1,
        createdAt: 1,
      },
    }
  );

  if (!creator) {
    throw new Error("Creator not found.");
  }

  const products = await productsCollection
    .find(
      {
        sellerId: creatorId,
        status: "approved",
      },
      {
        projection: {
          title: 1,
          description: 1,
          shortDescription: 1,
          price: 1,
          discountPrice: 1,
          category: 1,
          imageUrl: 1,
          sellerId: 1,
          sellerName: 1,
          averageRating: 1,
          reviewCount: 1,
          totalSales: 1,
          createdAt: 1,
        },
      }
    )
    .sort({ createdAt: -1 })
    .toArray();

  const publishedProducts = products.length;

  const totalRating = products.reduce(
    (sum, product) => sum + (Number(product.averageRating) || 0),
    0
  );

  const totalReviews = products.reduce(
    (sum, product) => sum + (Number(product.reviewCount) || 0),
    0
  );

  const totalSales = products.reduce(
    (sum, product) => sum + (Number(product.totalSales) || 0),
    0
  );

  const rating =
    publishedProducts > 0
      ? Number((totalRating / publishedProducts).toFixed(1))
      : 0;

  return {
    id: creator._id.toString(),
    name: creator.name || "PixelMart Creator",
    avatar: creator.image || "",
    memberSince: creator.createdAt || null,
    publishedProducts,
    rating,
    totalReviews,
    totalSales,
    products: products.map((product) => ({
      _id: product._id.toString(),
      title: product.title,
      description: product.description || product.shortDescription || "",
      shortDescription:
        product.shortDescription || product.description || "",
      price: Number(product.price) || 0,
      discountPrice: product.discountPrice ?? null,
      category: product.category || "Other",
      imageUrl: product.imageUrl || "",
      sellerId: product.sellerId || creatorId,
      sellerName: product.sellerName || creator.name || "PixelMart Creator",
      averageRating: Number(product.averageRating) || 0,
      reviewCount: Number(product.reviewCount) || 0,
      totalSales: Number(product.totalSales) || 0,
      createdAt: product.createdAt || null,
    })),
  };
};

export { getFeaturedCreators, getCreatorProfile };
