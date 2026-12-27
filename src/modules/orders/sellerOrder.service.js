
import { getDB } from "../../config/database.js";

// ==========================================
// GET SELLER ORDERS
// ==========================================

const getSellerOrders = async (sellerId, filters = {}) => {
  const db = getDB();
  const ordersCollection = db.collection("orders");

  const {
    search = "",
    paymentStatus = "",
    status = "",
    page = 1,
    limit = 10,
  } = filters;

  const currentPage = Math.max(1, Number(page) || 1);
  const perPage = Math.min(50, Math.max(1, Number(limit) || 10));

  // Always restrict results to the logged-in seller
  const query = { sellerId };

  if (search.trim()) {
    const searchRegex = new RegExp(
      search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      "i"
    );

    query.$or = [
      { buyerName: searchRegex },
      { productTitle: searchRegex },
      { transactionId: searchRegex },
    ];
  }

  if (paymentStatus) {
    query.paymentStatus = paymentStatus;
  }

  if (status) {
    query.status = status;
  }

  const totalOrders = await ordersCollection.countDocuments(query);

  const orders = await ordersCollection
    .find(query)
    .project({ sessionKey: 0 })
    .sort({ createdAt: -1 })
    .skip((currentPage - 1) * perPage)
    .limit(perPage)
    .toArray();

  return {
    orders,
    pagination: {
      currentPage,
      limit: perPage,
      totalOrders,
      totalPages: Math.ceil(totalOrders / perPage),
    },
  };
};

// ==========================================
// GET SELLER EARNINGS
// ==========================================

const getSellerEarnings = async (sellerId) => {
  const db = getDB();
  const ordersCollection = db.collection("orders");

  const statistics = await ordersCollection
    .aggregate([
      {
        $match: {
          sellerId,
          paymentStatus: "paid",
        },
      },
      {
        $group: {
          _id: null,
          totalSales: { $sum: "$price" },
          totalCommission: { $sum: "$commission" },
          totalEarnings: { $sum: "$sellerEarning" },
          totalPaidOrders: { $sum: 1 },
        },
      },
    ])
    .toArray();

  const summary = statistics[0] || {
    totalSales: 0,
    totalCommission: 0,
    totalEarnings: 0,
    totalPaidOrders: 0,
  };

  delete summary._id;

  return summary;
};

export {
  getSellerOrders,
  getSellerEarnings,
};
