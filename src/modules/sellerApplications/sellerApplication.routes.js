
import { Router } from "express";

import verifyToken from "../../middleware/verifyToken.js";
import verifyAdmin from "../../middleware/verifyAdmin.js";
import verifyBuyer from "../../middleware/verifyBuyer.js";

import {
  submitSellerApplicationController,
  getAllSellerApplicationsController,
  approveSellerApplicationController,
  rejectSellerApplicationController,
} from "./sellerApplication.controller.js";

const router = Router();

// Buyer submits a seller application
router.post(
  "/",
  verifyToken,
  verifyBuyer,
  submitSellerApplicationController
);

// Admin gets all seller applications
router.get(
  "/",
  verifyToken,
  verifyAdmin,
  getAllSellerApplicationsController
);

// Admin approves a seller application
router.patch(
  "/:applicationId/approve",
  verifyToken,
  verifyAdmin,
  approveSellerApplicationController
);

// Admin rejects a seller application
router.patch(
  "/:applicationId/reject",
  verifyToken,
  verifyAdmin,
  rejectSellerApplicationController
);

export default router;
