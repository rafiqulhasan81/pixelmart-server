
import express from "express";
import cors from "cors";

import verifyToken from "../middleware/verifyToken.js";

import userRoutes from "../modules/users/user.routes.js";
import sellerApplicationRoutes from "../modules/sellerApplications/sellerApplication.routes.js";
import productDetailsRouter from "../modules/products/productDetails.routes.js";
import orderRouter from "../modules/orders/order.routes.js";
import paymentRouter from "../modules/payments/payment.routes.js";
import reviewRoutes from "../modules/reviews/review.routes.js";
import adminOrderRouter from "../modules/orders/adminOrder.routes.js";
import publicCreatorRouter from "../modules/users/publicCreator.routes.js";
import sellerOrderRouter from "../modules/orders/sellerOrder.routes.js";
import recommendationRouter from "../modules/recommendations/recommendation.routes.js";

import {
  sellerProductRouter,
  adminProductRouter,
} from "../modules/products/product.routes.js";

import publicProductRouter from "../modules/products/publicProduct.routes.js";

const app = express();

// ==========================================
// CORS Configuration
// ==========================================

const allowedOrigins = [
  "http://localhost:3000",
  "https://pixelmart-sooty.vercel.app",
  "https://pixelmart-plum.vercel.app",
];

// SSLCommerz sends the buyer's browser back to these routes with a
// cross-origin POST (Origin: https://sandbox.sslcommerz.com). They are
// top-level form submissions, not XHR/fetch calls, so they do not need CORS
// headers and must never be rejected by the CORS allowlist.
const paymentCallbackRoutes = new Set([
  "/api/payments/success",
  "/api/payments/fail",
  "/api/payments/cancel",
  "/api/payments/ipn",
]);

const corsMiddleware = cors({
  origin: (origin, callback) => {
    // Allow requests without an Origin header (server-to-server, curl, etc.)
    if (!origin) {
      return callback(null, true);
    }

    // Allow configured frontend origins
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    console.error("Blocked CORS origin:", origin);

    // Deny by omitting CORS headers instead of throwing. Throwing here
    // reaches Express's default error handler and returns a 500 HTML page.
    return callback(null, false);
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
});

app.use((req, res, next) => {
  if (paymentCallbackRoutes.has(req.path.replace(/\/+$/, ""))) {
    return next();
  }

  return corsMiddleware(req, res, next);
});
// ==========================================
// Middleware
// ==========================================

// Authentication is handled by the Next.js frontend (Better Auth).
// Protected routes verify the JWT sent as `Authorization: Bearer <token>`
// against the frontend's JWKS in verifyToken.

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ==========================================
// API Routes
// ==========================================

// Seller Applications
app.use("/api/seller-applications", sellerApplicationRoutes);

// Public Product Details
app.use("/api/public/product-details", productDetailsRouter);


app.use("/api/seller", sellerOrderRouter);

// Public Creators
app.use("/api/public/creators", publicCreatorRouter);

// Orders
app.use("/api/orders", orderRouter);

// Reviews
app.use("/api/reviews", reviewRoutes);

// AI Product Recommendations
app.use("/api/recommendations", recommendationRouter);

// Admin Orders
app.use("/api/admin/orders", adminOrderRouter);

// Payments
app.use("/api/payments", paymentRouter);

// Admin Users
app.use("/api/admin/users", userRoutes);

// Public Products
app.use("/api/public/products", publicProductRouter);

// Seller Products
app.use("/api/products", sellerProductRouter);

// Admin Products
app.use("/api/admin/products", adminProductRouter);

// ==========================================
// Root Route
// ==========================================

app.get("/", (req, res) => {
  res.send("Hello Mr. Jhanson");
});

// ==========================================
// Authentication Check
// ==========================================

app.get("/auth-check", verifyToken, (req, res) => {
  res.status(200).json({
    success: true,
    message: "Authentication successful!",
    user: req.user,
  });
});

export default app;
