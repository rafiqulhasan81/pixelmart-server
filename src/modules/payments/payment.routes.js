
import { Router } from "express";
import verifyToken from "../../middleware/verifyToken.js";
import verifyBuyer from "../../middleware/verifyBuyer.js";
import { initiatePaymentController } from "./payment.controller.js";

const paymentRouter = Router();

paymentRouter.post(
  "/initiate",
  verifyToken,
  verifyBuyer,
  initiatePaymentController
);

export default paymentRouter;
