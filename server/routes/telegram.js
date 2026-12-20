import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { getLinkCode, getStatus, unlink } from "../controllers/telegramController.js";

const router = Router();

router.use(requireAuth);

router.post("/link-code", getLinkCode);
router.get("/status", getStatus);
router.delete("/link", unlink);

export default router;
