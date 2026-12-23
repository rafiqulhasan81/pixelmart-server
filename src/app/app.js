
import express from "express";
import cors from "cors";
import verifyToken from "../middleware/verifyToken.js";
import userRoutes from "../modules/users/user.routes.js";
import sellerApplicationRoutes from "../modules/sellerApplications/sellerApplication.routes.js";
import productDetailsRouter from "../modules/products/productDetails.routes.js";
import orderRouter from "../modules/orders/order.routes.js";
import paymentRouter from "../modules/payments/payment.routes.js";

import {
  sellerProductRouter,
  adminProductRouter,
} from "../modules/products/product.routes.js";

import publicProductRouter from "../modules/products/publicProduct.routes.js";

const app = express();

app.use(
  cors({
    origin: "http://localhost:3000",
    credentials: true,
  })
);

app.use(express.json());

// Seller Applications
app.use("/api/seller-applications", sellerApplicationRoutes);

app.use("/api/public/product-details", productDetailsRouter);
app.use("/api/orders", orderRouter);
app.use("/api/payments", paymentRouter);

// Admin Users
app.use("/api/admin/users", userRoutes);

// Public Products (No login required)
app.use("/api/public/products", publicProductRouter);

// Seller Products
app.use("/api/products", sellerProductRouter);

// Admin Products
app.use("/api/admin/products", adminProductRouter);

app.get("/", (req, res) => {
  res.send("Hello Mr. Jhanson");
});

// Authentication Check
app.get("/auth-check", verifyToken, (req, res) => {
  res.status(200).json({
    success: true,
    message: "Authentication successful!",
    user: req.user,
  });
});

export default app;
