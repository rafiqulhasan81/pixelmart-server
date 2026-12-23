
import { Router } from "express";

import verifyToken from "../../middleware/verifyToken.js";
import verifyBuyer from "../../middleware/verifyBuyer.js";

import { createOrderController } from "./order.controller.js";

const orderRouter = Router();

// Only authenticated Buyers can create orders
orderRouter.post("/", verifyToken, verifyBuyer, createOrderController);

export default orderRouter;
