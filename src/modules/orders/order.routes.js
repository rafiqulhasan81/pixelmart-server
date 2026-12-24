
import { Router } from "express";

import verifyToken from "../../middleware/verifyToken.js";
import verifyBuyer from "../../middleware/verifyBuyer.js";

import {
  createOrderController,
  downloadOrderController,
} from "./order.controller.js";

const orderRouter = Router();

// All order routes require Buyer authentication
orderRouter.use(verifyToken, verifyBuyer);

// Create a new order
orderRouter.post("/", createOrderController);

// Download purchased product
orderRouter.get(
  "/:orderId/download",
  downloadOrderController
);

export default orderRouter;
