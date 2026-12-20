import "dotenv/config";
import express from "express";
import cors from "cors";
import authRoutes from "./routes/auth.js";
import reportsRoutes from "./routes/reports.js";
import duelsRoutes from "./routes/duels.js";
import usersRoutes from "./routes/users.js";
import sessionsRoutes from "./routes/sessions.js";
import telegramRoutes from "./routes/telegram.js";
import achievementsRoutes from "./routes/achievements.js";
import fipiImageRoutes from "./routes/fipiImage.js";
import { createTables } from "./db/db.js";
import { startTelegramLinkBot } from "./services/telegramLinkBot.js";
import { startStreakReminders } from "./services/streakReminders.js";

const PORT = process.env.PORT || 4000;

createTables();

const app = express();
app.use(cors());
app.use(express.json());
// Нужно, чтобы req.ip в rateLimit брал реальный IP из X-Forwarded-For,
// если сервер стоит за прокси (nginx, Render, Railway и т.п.).
app.set("trust proxy", true);

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/reports", reportsRoutes);
app.use("/api/v1/duels", duelsRoutes);
app.use("/api/v1/users", usersRoutes);
app.use("/api/v1/sessions", sessionsRoutes);
app.use("/api/v1/telegram", telegramRoutes);
app.use("/api/v1/achievements", achievementsRoutes);
app.use("/api/v1/fipi-image", fipiImageRoutes);

app.get("/api/v1/health", (_req, res) => res.json({ status: "ok" }));

app.listen(PORT, () => {
  console.log(`Auth server: http://localhost:${PORT}`);
  startTelegramLinkBot();
  startStreakReminders();
});
