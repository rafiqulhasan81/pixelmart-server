
import {
  initiatePayment,
  validatePayment,
} from "./payment.service.js";

// ==========================================
// 1. Initiate Payment
// ==========================================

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
      "Invalid order amount.": 400,
      "Order payment status could not be updated.": 409,
    };

    return res.status(knownErrors[error.message] || 500).json({
      success: false,
      message: knownErrors[error.message]
        ? error.message
        : "Payment initiation failed.",
    });
  }
};

// ==========================================
// 2. Handle Successful Payment
// ==========================================

const paymentSuccessController = async (req, res) => {
  try {
    const { val_id, tran_id } = req.body;

    if (!val_id || !tran_id) {
      return res.redirect(
        `${process.env.FRONTEND_URL}/checkout/payment/failed`
      );
    }

    const result = await validatePayment(val_id, tran_id);

    return res.redirect(
      `${process.env.FRONTEND_URL}/checkout/payment/success?orderId=${encodeURIComponent(result.orderId)}`
    );
  } catch (error) {
    console.error("Payment Success Validation Error:", error);

    return res.redirect(
      `${process.env.FRONTEND_URL}/checkout/payment/failed`
    );
  }
};

// ==========================================
// 3. Handle Failed Payment
// ==========================================

const paymentFailController = async (req, res) => {
  try {
    console.log("SSLCommerz Payment Failed:", {
      tran_id: req.body.tran_id,
      status: req.body.status,
    });

    return res.redirect(
      `${process.env.FRONTEND_URL}/checkout/payment/failed`
    );
  } catch (error) {
    console.error("Payment Fail Callback Error:", error);

    return res.redirect(
      `${process.env.FRONTEND_URL}/checkout/payment/failed`
    );
  }
};

// ==========================================
// 4. Handle Cancelled Payment
// ==========================================

const paymentCancelController = async (req, res) => {
  try {
    console.log("SSLCommerz Payment Cancelled:", {
      tran_id: req.body.tran_id,
      status: req.body.status,
    });

    return res.redirect(
      `${process.env.FRONTEND_URL}/checkout/payment/cancelled`
    );
  } catch (error) {
    console.error("Payment Cancel Callback Error:", error);

    return res.redirect(
      `${process.env.FRONTEND_URL}/checkout/payment/cancelled`
    );
  }
};

// ==========================================
// 5. Handle IPN Notification
// ==========================================

const paymentIPNController = async (req, res) => {
  try {
    const { val_id, tran_id } = req.body;

    if (!val_id || !tran_id) {
      return res.status(400).json({
        success: false,
        message: "Invalid IPN notification.",
      });
    }

    const result = await validatePayment(val_id, tran_id);

    return res.status(200).json({
      success: true,
      message: result.alreadyPaid
        ? "Payment was already verified."
        : "Payment verified successfully.",
    });
  } catch (error) {
    console.error("Payment IPN Error:", error);

    return res.status(400).json({
      success: false,
      message: "Payment verification failed.",
    });
  }
};

// ==========================================
// Exports
// ==========================================

export {
  initiatePaymentController,
  paymentSuccessController,
  paymentFailController,
  paymentCancelController,
  paymentIPNController,
};
