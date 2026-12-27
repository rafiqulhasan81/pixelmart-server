
import express from "express";
import cors from "cors";
import { toNodeHandler } from "better-auth/node";

import { auth } from "../config/auth.js";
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
];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true,
  })
);

// ==========================================
// Better Auth Handler
// ==========================================

// Better Auth handler must come before body parsers.
app.all("/api/auth/*splat", toNodeHandler(auth));

// ==========================================
// Middleware
// ==========================================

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
