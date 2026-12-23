
import { Router } from "express";

import verifyToken from "../../middleware/verifyToken.js";
import verifySeller from "../../middleware/verifySeller.js";
import verifyAdmin from "../../middleware/verifyAdmin.js";

import {
  createProductController,
  getSellerProductsController,
  updateProductController,
  deleteProductController,
  getAllProductsForAdminController,
  approveProductController,
  rejectProductController,
} from "./product.controller.js";

// ==========================================
// SELLER ROUTES
// ==========================================

const sellerProductRouter = Router();

sellerProductRouter.use(verifyToken, verifySeller);

// Create Product
sellerProductRouter.post("/", createProductController);

// Get Seller's Own Products
sellerProductRouter.get("/my-products", getSellerProductsController);

// Update Product
sellerProductRouter.patch("/:productId", updateProductController);

// Delete Product
sellerProductRouter.delete("/:productId", deleteProductController);

// ==========================================
// ADMIN ROUTES
// ==========================================

const adminProductRouter = Router();

adminProductRouter.use(verifyToken, verifyAdmin);

// Get All Products
adminProductRouter.get("/", getAllProductsForAdminController);

// Approve Product
adminProductRouter.patch("/:productId/approve", approveProductController);

// Reject Product
adminProductRouter.patch("/:productId/reject", rejectProductController);

export {
  sellerProductRouter,
  adminProductRouter,
};
