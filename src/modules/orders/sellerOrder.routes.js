
import { Router } from "express";

import verifyToken from "../../middleware/verifyToken.js";
import verifySeller from "../../middleware/verifySeller.js";

import {
  getSellerOrdersController,
  getSellerEarningsController,
} from "./sellerOrder.controller.js";

const sellerOrderRouter = Router();

// All Seller Order routes require Seller authentication
sellerOrderRouter.use(verifyToken, verifySeller);

// Get Seller Orders
sellerOrderRouter.get("/orders", getSellerOrdersController);

// Get Seller Earnings
sellerOrderRouter.get("/earnings", getSellerEarningsController);

export default sellerOrderRouter;
