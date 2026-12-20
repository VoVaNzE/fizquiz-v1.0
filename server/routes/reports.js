import { Router } from "express";
import { createReport } from "../controllers/reportsController.js";
import { optionalAuth } from "../middleware/auth.js";
import { rateLimit } from "../middleware/rateLimit.js";

const router = Router();

// Не более 5 репортов с одного IP за 10 минут — защита от спама.
const reportRateLimit = rateLimit({ windowMs: 10 * 60 * 1000, max: 5 });

router.post("/", reportRateLimit, optionalAuth, createReport);

export default router;
