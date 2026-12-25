
import { Router } from "express";

import verifyToken from "../../middleware/verifyToken.js";
import verifyAdmin from "../../middleware/verifyAdmin.js";
import verifyBuyer from "../../middleware/verifyBuyer.js";

import {
  createReviewController,
  getProductReviewsController,
  getFeaturedReviewsController,
  getMyReviewsController,
  updateReviewController,
  deleteReviewController,
  getAllReviewsController,
  adminDeleteReviewController,
} from "./review.controller.js";

const router = Router();

// Public: Home Page-এর Featured Reviews
router.get("/featured", getFeaturedReviewsController);

// Public: একটি Product-এর Review দেখা
router.get("/product/:productId", getProductReviewsController);

// Buyer: নিজের Review দেখা
router.get("/my-reviews", verifyToken, verifyBuyer, getMyReviewsController);

// Buyer: নতুন Review তৈরি
router.post("/", verifyToken, verifyBuyer, createReviewController);

// Buyer: নিজের Review Update
router.patch("/:reviewId", verifyToken, verifyBuyer, updateReviewController);

// Buyer: নিজের Review Delete
router.delete("/:reviewId", verifyToken, verifyBuyer, deleteReviewController);

// Admin: সব Review দেখা
router.get("/", verifyToken, verifyAdmin, getAllReviewsController);

// Admin: যেকোনো Review Delete
router.delete(
  "/admin/:reviewId",
  verifyToken,
  verifyAdmin,
  adminDeleteReviewController
);

export default router;
