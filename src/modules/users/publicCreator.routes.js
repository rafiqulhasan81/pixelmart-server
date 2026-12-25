
import { Router } from "express";

import {
  getFeaturedCreatorsController,
} from "./publicCreator.controller.js";

const router = Router();

// Get Featured Creators (Public)
router.get("/", getFeaturedCreatorsController);

export default router;
