
import {
  createOrder,
  getMyPurchases,
  createSecureDownloadLink,
} from "./order.service.js";

// Create Order
const createOrderController = async (req, res) => {
  try {
    const { productId } = req.body;

    if (!productId) {
      return res.status(400).json({
        success: false,
        message: "Product ID is required.",
      });
    }

    const order = await createOrder(req.user, productId);

    return res.status(201).json({
      success: true,
      message: "Order created successfully. Awaiting payment.",
      order,
    });
  } catch (error) {
    console.error("Create Order Error:", error);

    const knownErrors = {
      "Invalid product ID.": 400,
      "Product not found or unavailable.": 404,
      "You cannot purchase your own product.": 403,
      "You have already purchased this product.": 409,
      "Invalid product price.": 400,
    };

    return res.status(knownErrors[error.message] || 500).json({
      success: false,
      message: knownErrors[error.message]
        ? error.message
        : "Failed to create order.",
    });
  }
};

// Get Buyer's Purchase History
const getMyPurchasesController = async (req, res) => {
  try {
    const purchases = await getMyPurchases(req.user.id);

    return res.status(200).json({
      success: true,
      message: "Purchase history retrieved successfully.",
      purchases,
    });
  } catch (error) {
    console.error("Get Purchase History Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve purchase history.",
    });
  }
};

// Download Purchased Product
const downloadOrderController = async (req, res) => {
  try {
    const { orderId } = req.params;

    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: "Order ID is required.",
      });
    }

    const result = await createSecureDownloadLink(
      req.user.id,
      orderId
    );

    return res.status(200).json({
      success: true,
      message: "Download link generated successfully.",
      data: result,
    });
  } catch (error) {
    console.error("Download Product Error:", error);

    const knownErrors = {
      "Invalid order ID.": 400,
      "Order not found or payment has not been completed.": 403,
      "Product is unavailable.": 404,
      "Product file is not available yet.": 404,
    };

    return res.status(knownErrors[error.message] || 500).json({
      success: false,
      message: knownErrors[error.message]
        ? error.message
        : "Failed to generate download link.",
    });
  }
};

export {
  createOrderController,
  getMyPurchasesController,
  downloadOrderController,
};
