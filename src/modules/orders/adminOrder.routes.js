
import { Router } from "express";

import verifyToken from "../../middleware/verifyToken.js";
import verifyAdmin from "../../middleware/verifyAdmin.js";

import {
  getAllOrdersController,
} from "./adminOrder.controller.js";

const adminOrderRouter = Router();

// All Admin Order routes require Admin authentication
adminOrderRouter.use(verifyToken, verifyAdmin);

// Get all orders
adminOrderRouter.get("/", getAllOrdersController);

export default adminOrderRouter;
