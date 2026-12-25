
import { ObjectId } from "mongodb";
import { getDB } from "../../config/database.js";

// Escape special characters in search text
const escapeRegex = (value) => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

// Get all orders for Admin
const getAllOrders = async (filters = {}) => {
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

  const query = {};

  // Search by Order ID or text fields
  if (search.trim()) {
    const searchText = search.trim();
    const searchRegex = new RegExp(escapeRegex(searchText), "i");

    const searchConditions = [
      { buyerName: searchRegex },
      { sellerName: searchRegex },
      { productTitle: searchRegex },
      { transactionId: searchRegex },
    ];

    if (ObjectId.isValid(searchText)) {
      searchConditions.push({
        _id: new ObjectId(searchText),
      });
    }

    query.$or = searchConditions;
  }

  // Filter by payment status
  if (paymentStatus) {
    query.paymentStatus = paymentStatus;
  }

  // Filter by order status
  if (status) {
    query.status = status;
  }

  const totalOrders = await ordersCollection.countDocuments(query);

  const orders = await ordersCollection
    .find(query)
    .project({
      sessionKey: 0,
    })
    .sort({ createdAt: -1 })
    .skip((currentPage - 1) * perPage)
    .limit(perPage)
    .toArray();

  // Calculate statistics from paid orders only
  const statistics = await ordersCollection
    .aggregate([
      {
        $match: {
          paymentStatus: "paid",
        },
      },
      {
        $group: {
          _id: null,
          totalSales: { $sum: "$price" },
          totalCommission: { $sum: "$commission" },
          totalSellerEarnings: { $sum: "$sellerEarning" },
          totalPaidOrders: { $sum: 1 },
        },
      },
    ])
    .toArray();

  const summary = statistics[0] || {
    totalSales: 0,
    totalCommission: 0,
    totalSellerEarnings: 0,
    totalPaidOrders: 0,
  };

  return {
    orders,
    summary,
    pagination: {
      currentPage,
      limit: perPage,
      totalOrders,
      totalPages: Math.ceil(totalOrders / perPage),
    },
  };
};

export { getAllOrders };
