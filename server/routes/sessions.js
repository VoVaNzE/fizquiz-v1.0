import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { rateLimit } from "../middleware/rateLimit.js";
import { createSession, listMySessions, getStreak } from "../controllers/sessionsController.js";

const router = Router();

// Занятия доступны только зарегистрированным пользователям.
router.use(requireAuth);

const createLimit = rateLimit({ windowMs: 60 * 1000, max: 30 });

router.post("/", createLimit, createSession);
router.get("/mine", listMySessions);
router.get("/streak", getStreak);

export default router;
