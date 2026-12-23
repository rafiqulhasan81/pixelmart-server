
import { Router } from "express";
import { getPublicProductsController } from "./publicProduct.controller.js";

const publicProductRouter = Router();

// Public route: No login required
publicProductRouter.get("/", getPublicProductsController);

export default publicProductRouter;
