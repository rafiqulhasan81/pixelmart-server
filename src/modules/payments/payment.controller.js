
import { initiatePayment } from "./payment.service.js";

const initiatePaymentController = async (req, res) => {
  try {
    const { orderId } = req.body;

    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: "Order ID is required.",
      });
    }

    const payment = await initiatePayment(req.user, orderId);

    return res.status(200).json({
      success: true,
      message: "Payment session created successfully.",
      gatewayUrl: payment.gatewayUrl,
      transactionId: payment.transactionId,
    });
  } catch (error) {
    console.error("Payment Initiation Error:", error);

    const knownErrors = {
      "Invalid order ID.": 400,
      "Order not found or payment is already processed.": 404,
      "Payment gateway configuration is missing.": 500,
      "Please update your name, email and phone number before payment.": 400,
      "Unable to initiate payment with SSLCommerz.": 502,
    };

    return res.status(knownErrors[error.message] || 500).json({
      success: false,
      message: knownErrors[error.message] || "Payment initiation failed.",
    });
  }
};

export { initiatePaymentController };
