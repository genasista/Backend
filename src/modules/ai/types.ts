/**
 * AI module types
 * Types for AI analysis requests and responses
 */

export interface AIAnalysisRequest {
  submissionId: string;
  assignmentId: string;
  studentId: string;
  content: string;
}

export interface AIAnalysisResponse {
  score: number;
  feedback: string;
  suggestions: string[];
  gradingCriteria: Array<{
    criterion: string;
    score: number;
  }>;
}

export interface PythonAPIError {
  error?: string;
  message?: string;
  detail?: string;
}