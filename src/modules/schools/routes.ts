import { Router } from "express";
import { listSchoolsHandler } from "./controller";

const router = Router();

router.get("/", listSchoolsHandler);

export default router;