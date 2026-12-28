
import { Router } from "express";

import { recommendProductsController } from "./recommendation.controller.js";

const router = Router();

// Lightweight per-IP rate limit so the AI-backed endpoint cannot be abused
// to burn provider credits. The store is in-memory (per server instance).
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 20;
const MAX_TRACKED_CLIENTS = 5000;
const requestLog = new Map();

const getClientKey = (req) => {
  const forwarded = req.headers["x-forwarded-for"];

  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim();
  }

  return req.ip || req.socket?.remoteAddress || "unknown";
};

const rateLimitRecommendations = (req, res, next) => {
  const now = Date.now();
  const key = getClientKey(req);
  const entry = requestLog.get(key);

  if (!entry || now - entry.start >= RATE_LIMIT_WINDOW_MS) {
    if (requestLog.size >= MAX_TRACKED_CLIENTS) {
      for (const [trackedKey, trackedEntry] of requestLog) {
        if (now - trackedEntry.start >= RATE_LIMIT_WINDOW_MS) {
          requestLog.delete(trackedKey);
        }
      }

      if (requestLog.size >= MAX_TRACKED_CLIENTS) {
        requestLog.clear();
      }
    }

    requestLog.set(key, { start: now, count: 1 });
    return next();
  }

  entry.count += 1;

  if (entry.count > RATE_LIMIT_MAX_REQUESTS) {
    const retryAfterSeconds = Math.ceil(
      (RATE_LIMIT_WINDOW_MS - (now - entry.start)) / 1000
    );

    res.set("Retry-After", String(retryAfterSeconds));

    return res.status(429).json({
      success: false,
      message:
        "Too many recommendation requests. Please wait a moment and try again.",
    });
  }

  return next();
};

// Public route: anyone can ask for product recommendations.
router.post("/", rateLimitRecommendations, recommendProductsController);

export default router;
