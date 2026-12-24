
import { Router } from "express";

import verifyToken from "../../middleware/verifyToken.js";
import verifySeller from "../../middleware/verifySeller.js";
import verifyAdmin from "../../middleware/verifyAdmin.js";
import uploadProductFile from "../../middleware/uploadProductFile.js";

import {
  createProductController,
  getSellerProductsController,
  updateProductController,
  deleteProductController,
  getAllProductsForAdminController,
  approveProductController,
  rejectProductController,
  uploadProductFileController,
} from "./product.controller.js";

// Seller Routes
const sellerProductRouter = Router();

sellerProductRouter.use(verifyToken, verifySeller);

sellerProductRouter.post("/", createProductController);

sellerProductRouter.get(
  "/my-products",
  getSellerProductsController
);

// Upload file for a specific product
sellerProductRouter.post(
  "/:productId/upload-file",
  uploadProductFile.single("file"),
  uploadProductFileController
);

sellerProductRouter.patch(
  "/:productId",
  updateProductController
);

sellerProductRouter.delete(
  "/:productId",
  deleteProductController
);

// Admin Routes
const adminProductRouter = Router();

adminProductRouter.use(verifyToken, verifyAdmin);

adminProductRouter.get(
  "/",
  getAllProductsForAdminController
);

adminProductRouter.patch(
  "/:productId/approve",
  approveProductController
);

adminProductRouter.patch(
  "/:productId/reject",
  rejectProductController
);

export {
  sellerProductRouter,
  adminProductRouter,
};
