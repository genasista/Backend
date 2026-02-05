import type { Request, Response } from "express";
import { sendSuccess, sendError } from "@core/http/respond";
import * as authService from "./service";

export async function loginHandler(req: Request, res: Response) {
  try {
    const { email, password, school_id } = req.body;

    if (!email || !password || !school_id) {
      return sendError(req, res, 400, "BadRequest", "Email, password och skola krävs");
    }

    const result = await authService.login({
      email,
      password,
      school_id: parseInt(school_id, 10),
    });

    return sendSuccess(req, res, result);
  } catch (error: any) {
    console.error("[auth] Login error:", error);
    return sendError(req, res, 401, "Unauthorized", error.message || "Inloggning misslyckades");
  }
}