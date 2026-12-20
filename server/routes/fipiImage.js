import { Router } from "express";
import { proxyFipiImage } from "../controllers/fipiImageController.js";
import { rateLimit } from "../middleware/rateLimit.js";

const router = Router();

// До 400 картинок с одного IP за 10 минут — хватает выгрузить весь банк темы
// с запасом, но не даёт гонять сервер как открытый прокси.
router.get("/", rateLimit({ windowMs: 10 * 60 * 1000, max: 400 }), proxyFipiImage);

export default router;
