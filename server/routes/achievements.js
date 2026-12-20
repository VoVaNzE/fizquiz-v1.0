import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { getMyAchievements, getPublicAchievements } from "../services/achievements.js";

const router = Router();

router.get("/mine", requireAuth, getMyAchievements);
// Публичный список — без авторизации, как и остальной публичный профиль
router.get("/:username", getPublicAchievements);

export default router;
