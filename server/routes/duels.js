import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { rateLimit } from "../middleware/rateLimit.js";
import {
  createDuel,
  joinDuelByCode,
  joinQueue,
  getQueueStatus,
  leaveQueue,
  getDuel,
  finishDuel,
  listMyDuels,
} from "../controllers/duelsController.js";

const router = Router();

// Дуэли доступны только зарегистрированным пользователям.
router.use(requireAuth);

// Небольшой лимит на создание дуэлей/постановку в очередь — от случайного спама.
const createLimit = rateLimit({ windowMs: 60 * 1000, max: 15 });

router.post("/", createLimit, createDuel);
router.post("/join", createLimit, joinDuelByCode);
router.post("/queue", createLimit, joinQueue);
router.get("/queue/:queueId", getQueueStatus);
router.delete("/queue/:queueId", leaveQueue);
router.get("/mine", listMyDuels);
router.get("/:id", getDuel);
router.post("/:id/finish", finishDuel);

export default router;
