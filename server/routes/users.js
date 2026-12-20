import { Router } from "express";
import { requireAuth, optionalAuth } from "../middleware/auth.js";
import { getLeaderboard, getMyProfile, getPublicProfile } from "../controllers/usersController.js";

const router = Router();

// Таблица лидеров видна всем, но если пользователь залогинен — подсвечиваем его строку.
router.get("/leaderboard", optionalAuth, getLeaderboard);

// Собственная статистика — только для залогиненных.
router.get("/me", requireAuth, getMyProfile);

// Публичный профиль другого игрока по имени пользователя.
router.get("/:username", getPublicProfile);

export default router;
