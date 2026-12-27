
import {
  getSellerOrders,
  getSellerEarnings,
} from "./sellerOrder.service.js";

// ==========================================
// GET SELLER ORDERS
// ==========================================

const getSellerOrdersController = async (req, res) => {
  try {
    const result = await getSellerOrders(req.user.id, req.query);

    return res.status(200).json({
      success: true,
      message: "Seller orders retrieved successfully.",
      ...result,
    });
  } catch (error) {
    console.error("Get Seller Orders Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve seller orders.",
    });
  }
};

// ==========================================
// GET SELLER EARNINGS
// ==========================================

const getSellerEarningsController = async (req, res) => {
  try {
    const summary = await getSellerEarnings(req.user.id);

    return res.status(200).json({
      success: true,
      message: "Seller earnings retrieved successfully.",
      summary,
    });
  } catch (error) {
    console.error("Get Seller Earnings Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve seller earnings.",
    });
  }
};

export {
  getSellerOrdersController,
  getSellerEarningsController,
};
