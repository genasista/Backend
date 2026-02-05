import type { Request, Response } from "express";
import { sendOk, sendError } from "@core/http/respond";
import * as schoolService from "./service";

export async function listSchoolsHandler(req: Request, res: Response) {
  try {
    const schools = await schoolService.listSchools();
    return sendOk(req, res, schools);
  } catch (error: any) {
    console.error("[schools] List error:", error);
    return sendError(req, res, 500, "InternalError", "Kunde inte hämta skolor");
  }
}