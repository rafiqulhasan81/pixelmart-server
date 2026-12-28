
import { Router } from "express";

import verifyToken from "../../middleware/verifyToken.js";
import verifyAdmin from "../../middleware/verifyAdmin.js";
import uploadAvatar from "../../middleware/uploadAvatar.js";

import {
  getAllUsersController,
  updateMyProfileController,
  updateMyAvatarController,
} from "./user.controller.js";

const router = Router();

// Get All Users (Admin Only)
router.get(
  "/",
  verifyToken,
  verifyAdmin,
  getAllUsersController
);

// Update Own Profile (Authenticated User)
router.patch(
  "/me",
  verifyToken,
  updateMyProfileController
);

// Update Own Profile Picture (Authenticated User - Admin / Buyer / Seller)
router.patch(
  "/me/avatar",
  verifyToken,
  uploadAvatar,
  updateMyAvatarController
);

export default router;
