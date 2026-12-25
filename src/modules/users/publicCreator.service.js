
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

export { getFeaturedCreators };
