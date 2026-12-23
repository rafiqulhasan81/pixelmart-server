import { Router } from "express";

import verifyToken from "../../middleware/verifyToken.js";
import verifyAdmin from "../../middleware/verifyAdmin.js";

import { getAllUsersController } from "./user.controller.js";

const router = Router();

// Get All Users (Admin Only)
router.get(
  "/",
  verifyToken,
  verifyAdmin,
  getAllUsersController
);

export default router;