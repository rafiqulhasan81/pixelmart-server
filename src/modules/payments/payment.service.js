
import { ObjectId } from "mongodb";
import { getDB } from "../../config/database.js";

// ==========================================
// 1. Initiate SSLCommerz Payment
// ==========================================

const initiatePayment = async (buyer, orderId) => {
  if (!ObjectId.isValid(orderId)) {
    throw new Error("Invalid order ID.");
  }

  const storeId = process.env.SSLCOMMERZ_STORE_ID;
  const storePassword = process.env.SSLCOMMERZ_STORE_PASSWORD;
  const backendUrl = process.env.BACKEND_URL;

  if (!storeId || !storePassword || !backendUrl) {
    throw new Error("Payment gateway configuration is missing.");
  }

  if (!buyer.name || !buyer.email || !buyer.phone) {
    throw new Error(
      "Please update your name, email and phone number before payment."
    );
  }

  const db = getDB();
  const ordersCollection = db.collection("orders");

  const order = await ordersCollection.findOne({
    _id: new ObjectId(orderId),
    buyerId: buyer.id,
    paymentStatus: "unpaid",
  });

  if (!order) {
    throw new Error("Order not found or payment is already processed.");
  }

  const price = Number(order.price);

  if (!Number.isFinite(price) || price <= 0) {
    throw new Error("Invalid order amount.");
  }

  const transactionId = `PM${order._id.toString()}`;

  const paymentData = new URLSearchParams({
    store_id: storeId,
    store_passwd: storePassword,
    total_amount: price.toFixed(2),
    currency: order.currency,
    tran_id: transactionId,

    success_url: `${backendUrl}/api/payments/success`,
    fail_url: `${backendUrl}/api/payments/fail`,
    cancel_url: `${backendUrl}/api/payments/cancel`,
    ipn_url: `${backendUrl}/api/payments/ipn`,

    cus_name: buyer.name,
    cus_email: buyer.email,
    cus_add1: buyer.address || "Not provided",
    cus_city: buyer.city || "Chattogram",
    cus_country: "Bangladesh",
    cus_phone: buyer.phone,

    shipping_method: "NO",
    product_name: order.productTitle,
    product_category: "Digital Product",
    product_profile: "general",
  });

  const response = await fetch(
    "https://sandbox.sslcommerz.com/gwprocess/v4/api.php",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: paymentData,
    }
  );

  const result = await response.json();

  if (
    !response.ok ||
    result.status !== "SUCCESS" ||
    !result.GatewayPageURL
  ) {
    console.error("SSLCommerz Initiation Error:", result);
    throw new Error("Unable to initiate payment with SSLCommerz.");
  }

  await ordersCollection.updateOne(
    {
      _id: order._id,
      paymentStatus: "unpaid",
    },
    {
      $set: {
        transactionId,
        sessionKey: result.sessionkey,
        paymentStatus: "processing",
        paymentMethod: "sslcommerz",
        updatedAt: new Date(),
      },
    }
  );

  return {
    gatewayUrl: result.GatewayPageURL,
    transactionId,
  };
};

// ==========================================
// 2. Validate SSLCommerz Payment
// ==========================================

const validatePayment = async (valId, transactionId) => {
  if (!valId || !transactionId) {
    throw new Error("Payment validation information is missing.");
  }

  const storeId = process.env.SSLCOMMERZ_STORE_ID;
  const storePassword = process.env.SSLCOMMERZ_STORE_PASSWORD;

  if (!storeId || !storePassword) {
    throw new Error("Payment gateway configuration is missing.");
  }

  const db = getDB();
  const ordersCollection = db.collection("orders");

  // Find our original order
  const order = await ordersCollection.findOne({
    transactionId,
  });

  if (!order) {
    throw new Error("Order not found for this transaction.");
  }

  // Already paid? Do not process it again.
  if (order.paymentStatus === "paid") {
    return {
      success: true,
      alreadyPaid: true,
      orderId: order._id.toString(),
    };
  }

  // Ask SSLCommerz to validate the transaction
  const validationUrl = new URL(
    "https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php"
  );

  validationUrl.searchParams.set("val_id", valId);
  validationUrl.searchParams.set("store_id", storeId);
  validationUrl.searchParams.set("store_passwd", storePassword);
  validationUrl.searchParams.set("format", "json");
  validationUrl.searchParams.set("v", "1");

  const response = await fetch(validationUrl);

  if (!response.ok) {
    throw new Error("SSLCommerz validation request failed.");
  }

  const validation = await response.json();

  // Check transaction status
  if (!["VALID", "VALIDATED"].includes(validation.status)) {
    throw new Error("SSLCommerz transaction is not valid.");
  }

  // Check transaction ID
  if (validation.tran_id !== order.transactionId) {
    throw new Error("Transaction ID does not match.");
  }

  // Check amount
  const expectedAmount = Math.round(Number(order.price) * 100);
  const receivedAmount = Math.round(Number(validation.amount) * 100);

  if (
    !Number.isFinite(receivedAmount) ||
    receivedAmount !== expectedAmount
  ) {
    throw new Error("Payment amount does not match.");
  }

  // Check currency
  if (validation.currency !== order.currency) {
    throw new Error("Payment currency does not match.");
  }

  // High-risk transactions must not be automatically approved.
  if (String(validation.risk_level) === "1") {
    await ordersCollection.updateOne(
      {
        _id: order._id,
        paymentStatus: "processing",
      },
      {
        $set: {
          paymentStatus: "on_hold",
          validationId: validation.val_id,
          riskLevel: validation.risk_level,
          updatedAt: new Date(),
        },
      }
    );

    throw new Error("Payment requires additional security verification.");
  }

  // Update order only after successful server-side validation
  const updateResult = await ordersCollection.updateOne(
    {
      _id: order._id,
      paymentStatus: "processing",
    },
    {
      $set: {
        paymentStatus: "paid",
        status: "completed",
        validationId: validation.val_id,
        bankTransactionId: validation.bank_tran_id || null,
        cardType: validation.card_type || null,
        validatedAt: new Date(),
        updatedAt: new Date(),
      },
    }
  );

  if (updateResult.modifiedCount === 0) {
    throw new Error("Order payment status could not be updated.");
  }

  return {
    success: true,
    alreadyPaid: false,
    orderId: order._id.toString(),
  };
};

export {
  initiatePayment,
  validatePayment,
};
