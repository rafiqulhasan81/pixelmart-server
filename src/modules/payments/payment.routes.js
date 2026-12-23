
import { Router } from "express";

import verifyToken from "../../middleware/verifyToken.js";
import verifyBuyer from "../../middleware/verifyBuyer.js";

import {
  initiatePaymentController,
  paymentSuccessController,
  paymentFailController,
  paymentCancelController,
  paymentIPNController,
} from "./payment.controller.js";

const paymentRouter = Router();

// Buyer protected route
paymentRouter.post(
  "/initiate",
  verifyToken,
  verifyBuyer,
  initiatePaymentController
);

// SSLCommerz callback routes
paymentRouter.post("/success", paymentSuccessController);
paymentRouter.post("/fail", paymentFailController);
paymentRouter.post("/cancel", paymentCancelController);
paymentRouter.post("/ipn", paymentIPNController);

export default paymentRouter;
