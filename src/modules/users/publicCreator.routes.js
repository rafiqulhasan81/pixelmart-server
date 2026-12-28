
import { Router } from "express";

import {
  getFeaturedCreatorsController,
  getCreatorProfileController,
} from "./publicCreator.controller.js";

const router = Router();

// Get Featured Creators (Public)
router.get("/", getFeaturedCreatorsController);

// Get Creator Profile by ID (Public)
router.get("/:creatorId", getCreatorProfileController);

export default router;
