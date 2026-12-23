
import { ObjectId } from "mongodb";
import { getDB } from "../../config/database.js";

const initiatePayment = async (buyer, orderId) => {
  if (!ObjectId.isValid(orderId)) {
    throw new Error("Invalid order ID.");
  }

  const storeId = process.env.SSLCOMMERZ_STORE_ID;
  const storePassword = process.env.SSLCOMMERZ_STORE_PASSWORD;
  const frontendUrl = process.env.FRONTEND_URL;
  const backendUrl = process.env.BACKEND_URL;

  if (!storeId || !storePassword || !frontendUrl || !backendUrl) {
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

export { initiatePayment };
