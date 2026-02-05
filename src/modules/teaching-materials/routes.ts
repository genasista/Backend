import { Router } from "express";
import * as ctrl from "./controller";

const router = Router();

router.post("/", ctrl.create);
router.get("/", ctrl.list);
router.get("/:id", ctrl.get);
router.put("/:id", ctrl.update);
router.delete("/:id", ctrl.remove);
router.post("/generate", ctrl.generate);
router.get("/:id/sections", ctrl.getSections);

export default router;