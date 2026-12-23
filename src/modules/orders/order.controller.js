
import { createOrder } from "./order.service.js";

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
      message:
        knownErrors[error.message]
          ? error.message
          : "Failed to create order.",
    });
  }
};

export { createOrderController };
