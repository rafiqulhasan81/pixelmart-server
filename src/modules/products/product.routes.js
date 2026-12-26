
import { Router } from "express";

import verifyToken from "../../middleware/verifyToken.js";
import verifySeller from "../../middleware/verifySeller.js";
import verifyAdmin from "../../middleware/verifyAdmin.js";

import uploadProductFile from "../../middleware/uploadProductFile.js";
import uploadProductImage from "../../middleware/uploadProductImage.js";

import {
  createProductController,
  getSellerProductsController,
  updateProductController,
  deleteProductController,
  getAllProductsForAdminController,
  approveProductController,
  rejectProductController,
  uploadProductFileController,
  uploadProductImagesController,
} from "./product.controller.js";

// ==========================================
// SELLER ROUTES
// ==========================================

const sellerProductRouter = Router();

// sellerProductRouter.use(verifyToken, verifySeller);

// Create Product
sellerProductRouter.post(
  "/",
  createProductController
);

// Get Seller Products
sellerProductRouter.get(
  "/my-products",
  getSellerProductsController
);

// Upload Product Images
sellerProductRouter.post(
  "/:productId/upload-images",
  uploadProductImage.array("images", 6),
  uploadProductImagesController
);

// Upload Product Digital File
sellerProductRouter.post(
  "/:productId/upload-file",
  uploadProductFile.single("file"),
  uploadProductFileController
);

// Update Product
sellerProductRouter.patch(
  "/:productId",
  updateProductController
);

// Delete Product
sellerProductRouter.delete(
  "/:productId",
  deleteProductController
);

// ==========================================
// ADMIN ROUTES
// ==========================================

const adminProductRouter = Router();

adminProductRouter.use(verifyToken, verifyAdmin);

// Get All Products
adminProductRouter.get(
  "/",
  getAllProductsForAdminController
);

// Approve Product
adminProductRouter.patch(
  "/:productId/approve",
  approveProductController
);

// Reject Product
adminProductRouter.patch(
  "/:productId/reject",
  rejectProductController
);

// ==========================================
// EXPORT ROUTERS
// ==========================================

export {
  sellerProductRouter,
  adminProductRouter,
};
