
import { Router } from "express";
import { getProductDetailsController } from "./productDetails.controller.js";

const productDetailsRouter = Router();

productDetailsRouter.get(
  "/:productId",
  getProductDetailsController
);

export default productDetailsRouter;
