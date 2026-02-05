/**
 * AI Controller
 * HTTP handlers for AI analysis endpoints
 */

import type { Request, Response } from "express";
import { sendOk, sendError } from "@core/http/respond";
import { AIService } from "./service";
import { getDb } from "@core/db";
import crypto from "crypto";

const aiService = new AIService();

/**
 * Write audit log for AI operations
 */
async function writeAuditLog(
  req: Request,
  action: string,
  resourceId: string | null,
  details?: unknown
) {
  const db = getDb();
  const id = crypto.randomUUID();
  const user = (req as any).user ?? {};

  await db.query(
    `INSERT INTO app.audit_log
       (id, actor_sub, actor_roles, action, resource, resource_id, reason, details, correlation_id, path)
     VALUES
       ($1,$2,$3::text[],$4,$5,$6,$7,$8,$9,$10)`,
    [
      id,
      user?.sub ?? null,
      Array.isArray(user?.roles) ? user.roles : [],
      action,
      "ai_analysis",
      resourceId,
      `ai:analyze:${action}`,
      details ? JSON.stringify(details) : null,
      (req as any).correlationId ?? null,
      req.originalUrl ?? null,
    ]
  );
}

/**
 * POST /api/ai/analyze
 * SCRUM-28.2: Main AI analysis endpoint
 */
export async function analyze(req: Request, res: Response) {
  // Validate input
  const { submission_id, assignment_id, student_id, content } = req.body ?? {};

  if (!submission_id || !assignment_id || !student_id || !content) {
    return sendError(
      req,
      res,
      400,
      "BadRequest",
      "Missing required fields: submission_id, assignment_id, student_id, content"
    );
  }

  console.log("[AI Controller] Starting analysis for submission:", submission_id);

  // Check if submission exists
  const db = getDb();
  const { rows: submissionRows } = await db.query(
    "SELECT submission_id, status FROM app.submissions WHERE submission_id = $1",
    [submission_id]
  );

  if (submissionRows.length === 0) {
    return sendError(req, res, 404, "NotFound", "Submission not found");
  }

  // SCRUM-28.2: Call AI Service
  const pythonResponse = await aiService.analyzeSubmission({
    submissionId: submission_id,
    assignmentId: assignment_id,
    studentId: student_id,
    content,
  });

  // 🔧 FIX: Extract analysis from Python API response
  // Python API wraps result in { success: true, analysis: {...} }
  // For backward compatibility, if response is already in correct format, use it as-is
  const analysis = (pythonResponse as any).analysis || pythonResponse;

  console.log("[AI Controller] Analysis complete, updating submission status");

  // SCRUM-28.2: Update submission status to 'ai_analyzed'
  await db.query(
    "UPDATE app.submissions SET status = $1, updated_at = now() WHERE submission_id = $2",
    ["ai_analyzed", submission_id]
  );

  // SCRUM-28.2: Save AI analysis result
  const aiResultId = crypto.randomUUID();
  await db.query(
    `INSERT INTO app.ai_analysis_results 
     (id, submission_id, score, feedback, suggestions, grading_criteria, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, now())
     ON CONFLICT (submission_id) DO UPDATE SET
       score = $3,
       feedback = $4,
       suggestions = $5,
       grading_criteria = $6,
       created_at = now()`,
    [
      aiResultId,
      submission_id,
      analysis.score,
      analysis.feedback,
      JSON.stringify(analysis.suggestions),
      JSON.stringify(analysis.gradingCriteria),
    ]
  );

  // SCRUM-28.2: Update submission status to 'pending_approval'
  await db.query(
    "UPDATE app.submissions SET status = $1, updated_at = now() WHERE submission_id = $2",
    ["pending_approval", submission_id]
  );

  console.log("[AI Controller] Submission updated to pending_approval");

  // Audit log
  await writeAuditLog(req, "analyze", submission_id, {
    assignmentId: assignment_id,
    studentId: student_id,
    score: analysis.score,
  });

  // SCRUM-28.2: Return analysis result
  return sendOk(req, res, {
    success: true,
    analysis,
    status: "pending_approval",
  });
}

/**
 * GET /api/ai/health
 * Check if Python AI API is reachable
 */
export async function health(req: Request, res: Response) {
  const testService = new AIService();
  
  const result = await testService.analyzeSubmission({
    submissionId: "test",
    assignmentId: "test",
    studentId: "test",
    content: "test",
  });

  return sendOk(req, res, {
    python_api: "reachable",
    mock_mode: process.env.USE_MOCK_AI === "true",
    result: result ? "ok" : "error",
  });
}



// /**
//  * AI Controller
//  * HTTP handlers for AI analysis endpoints
//  */

// import type { Request, Response } from "express";
// import { sendOk, sendError } from "@core/http/respond";
// import { AIService } from "./service";
// import { getDb } from "@core/db";
// import crypto from "crypto";

// const aiService = new AIService();

// /**
//  * Write audit log for AI operations
//  */
// async function writeAuditLog(
//   req: Request,
//   action: string,
//   resourceId: string | null,
//   details?: unknown
// ) {
//   const db = getDb();
//   const id = crypto.randomUUID();
//   const user = (req as any).user ?? {};

//   await db.query(
//     `INSERT INTO app.audit_log
//        (id, actor_sub, actor_roles, action, resource, resource_id, reason, details, correlation_id, path)
//      VALUES
//        ($1,$2,$3::text[],$4,$5,$6,$7,$8,$9,$10)`,
//     [
//       id,
//       user?.sub ?? null,
//       Array.isArray(user?.roles) ? user.roles : [],
//       action,
//       "ai_analysis",
//       resourceId,
//       `ai:analyze:${action}`,
//       details ? JSON.stringify(details) : null,
//       (req as any).correlationId ?? null,
//       req.originalUrl ?? null,
//     ]
//   );
// }

// /**
//  * POST /api/ai/analyze
//  * SCRUM-28.2: Main AI analysis endpoint
//  */
// export async function analyze(req: Request, res: Response) {
//   // Validate input
//   const { submission_id, assignment_id, student_id, content } = req.body ?? {};

//   if (!submission_id || !assignment_id || !student_id || !content) {
//     return sendError(
//       req,
//       res,
//       400,
//       "BadRequest",
//       "Missing required fields: submission_id, assignment_id, student_id, content"
//     );
//   }

//   console.log("[AI Controller] Starting analysis for submission:", submission_id);

//   // Check if submission exists
//   const db = getDb();
//   const { rows: submissionRows } = await db.query(
//     "SELECT submission_id, status FROM app.submissions WHERE submission_id = $1",
//     [submission_id]
//   );

//   if (submissionRows.length === 0) {
//     return sendError(req, res, 404, "NotFound", "Submission not found");
//   }

//   // SCRUM-28.2: Call AI Service
//   const analysis = await aiService.analyzeSubmission({
//     submissionId: submission_id,
//     assignmentId: assignment_id,
//     studentId: student_id,
//     content,
//   });

//   console.log("[AI Controller] Analysis complete, updating submission status");

//   // SCRUM-28.2: Update submission status to 'ai_analyzed'
//   await db.query(
//     "UPDATE app.submissions SET status = $1, updated_at = now() WHERE submission_id = $2",
//     ["ai_analyzed", submission_id]
//   );

//   // SCRUM-28.2: Save AI analysis result
//   const aiResultId = crypto.randomUUID();
//   await db.query(
//     `INSERT INTO app.ai_analysis_results 
//      (id, submission_id, score, feedback, suggestions, grading_criteria, created_at)
//      VALUES ($1, $2, $3, $4, $5, $6, now())
//      ON CONFLICT (submission_id) DO UPDATE SET
//        score = $3,
//        feedback = $4,
//        suggestions = $5,
//        grading_criteria = $6,
//        created_at = now()`,
//     [
//       aiResultId,
//       submission_id,
//       analysis.score,
//       analysis.feedback,
//       JSON.stringify(analysis.suggestions),
//       JSON.stringify(analysis.gradingCriteria),
//     ]
//   );

//   // SCRUM-28.2: Update submission status to 'pending_approval'
//   await db.query(
//     "UPDATE app.submissions SET status = $1, updated_at = now() WHERE submission_id = $2",
//     ["pending_approval", submission_id]
//   );

//   console.log("[AI Controller] Submission updated to pending_approval");

//   // Audit log
//   await writeAuditLog(req, "analyze", submission_id, {
//     assignmentId: assignment_id,
//     studentId: student_id,
//     score: analysis.score,
//   });

//   // SCRUM-28.2: Return analysis result
//   return sendOk(req, res, {
//     success: true,
//     analysis,
//     status: "pending_approval",
//   });
// }

// /**
//  * GET /api/ai/health
//  * Check if Python AI API is reachable
//  */
// export async function health(req: Request, res: Response) {
//   const testService = new AIService();
  
//   const result = await testService.analyzeSubmission({
//     submissionId: "test",
//     assignmentId: "test",
//     studentId: "test",
//     content: "test",
//   });

//   return sendOk(req, res, {
//     python_api: "reachable",
//     mock_mode: process.env.USE_MOCK_AI === "true",
//     result: result ? "ok" : "error",
//   });
// }