/**
 * AI Analysis Service
 * Handles communication with Python AI API with retry, timeout, and error handling
 * Used by SCRUM-28 (submissions), SCRUM-32 (exams), SCRUM-33 (teaching materials)
 * 
 * NOTE: Currently uses FORM DATA for analyze endpoint because Python API hasn't 
 * updated to JSON yet. When Python API supports JSON, uncomment the old code below.
 */

import type { AIAnalysisRequest, AIAnalysisResponse, PythonAPIError } from "./types";
import { AIError, TimeoutError, PythonAPIConnectionError } from "./errors";

export class AIService {
  private pythonApiUrl: string;
  private pythonApiKey: string;
  private timeout: number = 30000; // 30 seconds
  private maxRetries: number = 3;
  private useMock: boolean;

  constructor() {
    this.pythonApiUrl = process.env.PYTHON_API_URL || "http://localhost:8000";
    this.pythonApiKey = process.env.PYTHON_API_KEY || "";
    this.useMock = (process.env.USE_MOCK_AI || "true").toLowerCase() === "true";

    console.log("[AIService] Initialized:", {
      pythonApiUrl: this.pythonApiUrl,
      useMock: this.useMock,
      timeout: this.timeout,
      maxRetries: this.maxRetries,
      hasApiKey: !!this.pythonApiKey,
    });
  }

  /**
   * SCRUM-28: Analyze a submission using Python AI API
   */
  async analyzeSubmission(data: AIAnalysisRequest): Promise<AIAnalysisResponse> {
    console.log("[AIService] Starting analysis:", {
      submissionId: data.submissionId,
      useMock: this.useMock,
    });

    return this.callAPI<AIAnalysisResponse>({
      endpoint: "/api/version1/assignments/process/analyze",
      data: {
        submission_id: data.submissionId,
        assignment_id: data.assignmentId,
        student_id: data.studentId,
        content: data.content,
      },
      mockResponse: () => this.mockAnalysis(data),
    });
  }

  /**
   * SCRUM-32: Generate exam questions using Python AI API
   */
  async generateExamQuestions(options: {
    examId: string;
    topic: string;
    difficulty: string;
    questionCount: number;
  }): Promise<any> {
    console.log("[AIService] Generating exam questions:", {
      examId: options.examId,
      topic: options.topic,
      useMock: this.useMock,
    });

    return this.callAPI({
      endpoint: "/api/version1/exams/generate-questions",
      data: {
        exam_id: options.examId,
        topic: options.topic,
        difficulty: options.difficulty,
        question_count: options.questionCount,
      },
      mockResponse: () => this.mockExamQuestions(options),
    });
  }

  /**
   * SCRUM-33: Generate teaching material using Python AI API
   */
  async generateTeachingMaterial(options: {
    topic: string;
    materialType: string;
    targetAudience?: string;
  }): Promise<any> {
    console.log("[AIService] Generating teaching material:", {
      topic: options.topic,
      materialType: options.materialType,
      useMock: this.useMock,
    });

    return this.callAPI({
      // endpoint: "/api/version1/materials/generate",
      endpoint: "/api/version1/teaching/generate-materials",
      data: {
        topic: options.topic,
        material_type: options.materialType,
        target_audience: options.targetAudience,
      },
      mockResponse: () => this.mockTeachingMaterial(options),
    });
  }

  /**
   * Generic method to call Python API with retry and timeout
   */
  private async callAPI<T = any>(options: {
    endpoint: string;
    data: any;
    mockResponse: () => Promise<T>;
  }): Promise<T> {
    if (this.useMock) {
      console.log("[AIService] Using MOCK response for:", options.endpoint);
      return options.mockResponse();
    }

    return this.withRetry(async () => {
      return this.withTimeout(this.makePythonRequest<T>(options.endpoint, options.data));
    });
  }

  /**
   * Make HTTP request to Python API
   * 
   * TEMPORARY: Uses Form data for /analyze endpoint because Python API 
   * hasn't been updated to accept JSON yet (as of 2025-11-25).
   * Other endpoints use JSON.
   */
  private async makePythonRequest<T>(endpoint: string, data: any): Promise<T> {
    console.log("[AIService] Calling Python API:", `${this.pythonApiUrl}${endpoint}`);

    try {
      const headers: Record<string, string> = {};

      // Add API key if configured
      if (this.pythonApiKey) {
        headers["X-Api-Key"] = this.pythonApiKey;
      }

      let body: string | URLSearchParams;

      // TEMPORARY FIX: Analyze endpoint still uses Form data
      // TODO: Switch to JSON when Python API is updated
      if (endpoint.includes("/analyze")) {
        console.log("[AIService] Using FORM DATA for analyze endpoint (temporary)");
        const formData = new URLSearchParams();
        formData.append("content", data.content || "");
        formData.append("assignment_id", data.assignment_id || "");
        formData.append("student_id", data.student_id || "");
        formData.append("submission_id", data.submission_id || "");
        body = formData;
        // URLSearchParams sets Content-Type automatically to application/x-www-form-urlencoded
      } else {
        // All other endpoints use JSON
        headers["Content-Type"] = "application/json";
        body = JSON.stringify(data);
      }

      const response = await fetch(`${this.pythonApiUrl}${endpoint}`, {
        method: "POST",
        headers,
        body,
      });

      if (!response.ok) {
        const errorData = (await response.json().catch(() => ({}))) as PythonAPIError;
        const errorMsg =
          errorData.message || errorData.error || errorData.detail || `HTTP ${response.status}`;

        throw new AIError(
          `Python API error: ${errorMsg}`,
          response.status,
          response.status >= 500
        );
      }

      const result = (await response.json()) as T;
      
      // 🔍 LOG PYTHON API RESPONSE FOR DEBUGGING
      console.log("[AIService] Python API success");
      console.log("[AIService] Python API response:", JSON.stringify(result, null, 2));
      
      return result;
    } catch (error) {
      // Re-throw our custom errors as-is
      if (error instanceof AIError) {
        throw error;
      }

      // Network errors (ECONNREFUSED, etc.)
      if (error instanceof Error && error.message.includes("fetch failed")) {
        throw new PythonAPIConnectionError(
          `Cannot connect to Python API at ${this.pythonApiUrl}`
        );
      }

      // Wrap unknown errors
      throw new AIError(error instanceof Error ? error.message : "Unknown AI API error");
    }
  }

  /**
   * Timeout wrapper
   */
  private async withTimeout<T>(promise: Promise<T>): Promise<T> {
    return Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        setTimeout(() => reject(new TimeoutError()), this.timeout);
      }),
    ]);
  }

  /**
   * Retry logic with exponential backoff
   */
  private async withRetry<T>(fn: () => Promise<T>): Promise<T> {
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      try {
        return await fn();
      } catch (error) {
        lastError = error as Error;

        // Don't retry if error is marked as non-retryable
        if (error instanceof AIError && !error.retryable) {
          console.log("[AIService] Non-retryable error, aborting");
          throw error;
        }

        // Don't retry on last attempt
        if (attempt === this.maxRetries) {
          console.log(`[AIService] Max retries (${this.maxRetries}) reached`);
          break;
        }

        // Exponential backoff
        const delayMs = Math.pow(2, attempt) * 1000;
        console.log(
          `[AIService] Retry ${attempt}/${this.maxRetries} after ${delayMs}ms:`,
          error instanceof Error ? error.message : "Unknown error"
        );
        await this.sleep(delayMs);
      }
    }

    throw lastError!;
  }

  /**
   * Mock responses for development/testing
   */
  private mockAnalysis(_data: AIAnalysisRequest): Promise<AIAnalysisResponse> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          score: 85,
          feedback:
            "Mock AI analysis - Good work! The submission demonstrates understanding of key concepts. " +
            "Consider adding more detailed examples and improving the structure.",
          suggestions: [
            "Add more concrete examples",
            "Improve overall structure and flow",
            "Expand on the conclusion",
          ],
          gradingCriteria: [
            { criterion: "Content Quality", score: 90 },
            { criterion: "Structure", score: 80 },
            { criterion: "Examples", score: 85 },
          ],
        });
      }, 500);
    });
  }

  private mockExamQuestions(options: {
    topic: string;
    difficulty: string;
    questionCount: number;
  }): Promise<any> {
    return new Promise((resolve) => {
      setTimeout(() => {
        const questions = [];
        for (let i = 1; i <= options.questionCount; i++) {
          questions.push({
            question: `Mock Question ${i} about ${options.topic}`,
            type: "multiple_choice",
            options: ["Option A", "Option B", "Option C", "Option D"],
            correct_answer: "Option A",
            explanation: `This is the correct answer because... (${options.difficulty} difficulty)`,
            points: 5,
          });
        }
        resolve({ questions });
      }, 800);
    });
  }

  private mockTeachingMaterial(options: {
    topic: string;
    materialType: string;
  }): Promise<any> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          title: `${options.materialType}: ${options.topic}`,
          content: `Mock generated teaching material about ${options.topic}.\n\n` +
            "This is a comprehensive guide that covers all essential aspects...",
          sections: [
            {
              title: "Introduction",
              content: `Introduction to ${options.topic}...`,
              duration_minutes: 10,
            },
            {
              title: "Main Content",
              content: "Detailed explanation of key concepts...",
              duration_minutes: 30,
            },
            {
              title: "Activities",
              content: "Hands-on exercises and group work...",
              duration_minutes: 20,
            },
            {
              title: "Summary",
              content: "Key takeaways and review...",
              duration_minutes: 10,
            },
          ],
          estimated_duration_minutes: 70,
        });
      }, 1000);
    });
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}



/**
 * AI Analysis Service
 * Handles communication with Python AI API with retry, timeout, and error handling
 * Used by SCRUM-28 (submissions), SCRUM-32 (exams), SCRUM-33 (teaching materials)
 */

// JSON VERSION
// ___________________________________________________________________________________________________________

// import type { AIAnalysisRequest, AIAnalysisResponse, PythonAPIError } from "./types";
// import { AIError, TimeoutError, PythonAPIConnectionError } from "./errors";

// export class AIService {
//   private pythonApiUrl: string;
//   private pythonApiKey: string;
//   private timeout: number = 30000; // 30 seconds
//   private maxRetries: number = 3;
//   private useMock: boolean;

//   constructor() {
//     this.pythonApiUrl = process.env.PYTHON_API_URL || "http://localhost:8000";
//     this.pythonApiKey = process.env.PYTHON_API_KEY || "";
//     this.useMock = (process.env.USE_MOCK_AI || "true").toLowerCase() === "true";

//     console.log("[AIService] Initialized:", {
//       pythonApiUrl: this.pythonApiUrl,
//       useMock: this.useMock,
//       timeout: this.timeout,
//       maxRetries: this.maxRetries,
//       hasApiKey: !!this.pythonApiKey,
//     });
//   }

//   /**
//    * SCRUM-28: Analyze a submission using Python AI API
//    */
//   async analyzeSubmission(data: AIAnalysisRequest): Promise<AIAnalysisResponse> {
//     console.log("[AIService] Starting analysis:", {
//       submissionId: data.submissionId,
//       useMock: this.useMock,
//     });

//     return this.callAPI<AIAnalysisResponse>({
//       endpoint: "/api/version1/assignments/process/analyze",
//       data: {
//         submission_id: data.submissionId,
//         assignment_id: data.assignmentId,
//         student_id: data.studentId,
//         content: data.content,
//       },
//       mockResponse: () => this.mockAnalysis(data),
//     });
//   }

//   /**
//    * SCRUM-32: Generate exam questions using Python AI API
//    */
//   async generateExamQuestions(options: {
//     examId: string;
//     topic: string;
//     difficulty: string;
//     questionCount: number;
//   }): Promise<any> {
//     console.log("[AIService] Generating exam questions:", {
//       examId: options.examId,
//       topic: options.topic,
//       useMock: this.useMock,
//     });

//     return this.callAPI({
//       endpoint: "/api/version1/exams/generate-questions",
//       data: {
//         exam_id: options.examId,
//         topic: options.topic,
//         difficulty: options.difficulty,
//         question_count: options.questionCount,
//       },
//       mockResponse: () => this.mockExamQuestions(options),
//     });
//   }

//   /**
//    * SCRUM-33: Generate teaching material using Python AI API
//    */
//   async generateTeachingMaterial(options: {
//     topic: string;
//     materialType: string;
//     targetAudience?: string;
//   }): Promise<any> {
//     console.log("[AIService] Generating teaching material:", {
//       topic: options.topic,
//       materialType: options.materialType,
//       useMock: this.useMock,
//     });

//     return this.callAPI({
//       endpoint: "/api/version1/materials/generate",
//       data: {
//         topic: options.topic,
//         material_type: options.materialType,
//         target_audience: options.targetAudience,
//       },
//       mockResponse: () => this.mockTeachingMaterial(options),
//     });
//   }

//   /**
//    * Generic method to call Python API with retry and timeout
//    */
//   private async callAPI<T = any>(options: {
//     endpoint: string;
//     data: any;
//     mockResponse: () => Promise<T>;
//   }): Promise<T> {
//     if (this.useMock) {
//       console.log("[AIService] Using MOCK response for:", options.endpoint);
//       return options.mockResponse();
//     }

//     return this.withRetry(async () => {
//       return this.withTimeout(this.makePythonRequest<T>(options.endpoint, options.data));
//     });
//   }

//   /**
//    * Make HTTP request to Python API
//    */
//   private async makePythonRequest<T>(endpoint: string, data: any): Promise<T> {
//     console.log("[AIService] Calling Python API:", `${this.pythonApiUrl}${endpoint}`);

//     try {
//       const headers: Record<string, string> = {
//         "Content-Type": "application/json",
//       };

//       // Add API key if configured
//       if (this.pythonApiKey) {
//         headers["X-Api-Key"] = this.pythonApiKey;
//       }

//       const response = await fetch(`${this.pythonApiUrl}${endpoint}`, {
//         method: "POST",
//         headers,
//         body: JSON.stringify(data),
//       });

//       if (!response.ok) {
//         const errorData = (await response.json().catch(() => ({}))) as PythonAPIError;
//         const errorMsg =
//           errorData.message || errorData.error || errorData.detail || `HTTP ${response.status}`;

//         throw new AIError(
//           `Python API error: ${errorMsg}`,
//           response.status,
//           response.status >= 500 // 5xx errors are retryable
//         );
//       }

//       const result = (await response.json()) as T;
//       console.log("[AIService] Python API success");
//       return result;
//     } catch (error) {
//       // Re-throw our custom errors as-is
//       if (error instanceof AIError) {
//         throw error;
//       }

//       // Network errors (ECONNREFUSED, etc.)
//       if (error instanceof Error && error.message.includes("fetch failed")) {
//         throw new PythonAPIConnectionError(
//           `Cannot connect to Python API at ${this.pythonApiUrl}`
//         );
//       }

//       // Wrap unknown errors
//       throw new AIError(error instanceof Error ? error.message : "Unknown AI API error");
//     }
//   }

//   /**
//    * Timeout wrapper
//    */
//   private async withTimeout<T>(promise: Promise<T>): Promise<T> {
//     return Promise.race([
//       promise,
//       new Promise<T>((_, reject) => {
//         setTimeout(() => reject(new TimeoutError()), this.timeout);
//       }),
//     ]);
//   }

//   /**
//    * Retry logic with exponential backoff
//    */
//   private async withRetry<T>(fn: () => Promise<T>): Promise<T> {
//     let lastError: Error | null = null;

//     for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
//       try {
//         return await fn();
//       } catch (error) {
//         lastError = error as Error;

//         // Don't retry if error is marked as non-retryable
//         if (error instanceof AIError && !error.retryable) {
//           console.log("[AIService] Non-retryable error, aborting");
//           throw error;
//         }

//         // Don't retry on last attempt
//         if (attempt === this.maxRetries) {
//           console.log(`[AIService] Max retries (${this.maxRetries}) reached`);
//           break;
//         }

//         // Exponential backoff
//         const delayMs = Math.pow(2, attempt) * 1000;
//         console.log(
//           `[AIService] Retry ${attempt}/${this.maxRetries} after ${delayMs}ms:`,
//           error instanceof Error ? error.message : "Unknown error"
//         );
//         await this.sleep(delayMs);
//       }
//     }

//     throw lastError!;
//   }

//   /**
//    * Mock responses for development/testing
//    */
//   private mockAnalysis(_data: AIAnalysisRequest): Promise<AIAnalysisResponse> {
//     return new Promise((resolve) => {
//       setTimeout(() => {
//         resolve({
//           score: 85,
//           feedback:
//             "Mock AI analysis - Good work! The submission demonstrates understanding of key concepts. " +
//             "Consider adding more detailed examples and improving the structure.",
//           suggestions: [
//             "Add more concrete examples",
//             "Improve overall structure and flow",
//             "Expand on the conclusion",
//           ],
//           gradingCriteria: [
//             { criterion: "Content Quality", score: 90 },
//             { criterion: "Structure", score: 80 },
//             { criterion: "Examples", score: 85 },
//           ],
//         });
//       }, 500);
//     });
//   }

//   private mockExamQuestions(options: {
//     topic: string;
//     difficulty: string;
//     questionCount: number;
//   }): Promise<any> {
//     return new Promise((resolve) => {
//       setTimeout(() => {
//         const questions = [];
//         for (let i = 1; i <= options.questionCount; i++) {
//           questions.push({
//             question: `Mock Question ${i} about ${options.topic}`,
//             type: "multiple_choice",
//             options: ["Option A", "Option B", "Option C", "Option D"],
//             correct_answer: "Option A",
//             explanation: `This is the correct answer because... (${options.difficulty} difficulty)`,
//             points: 5,
//           });
//         }
//         resolve({ questions });
//       }, 800);
//     });
//   }

//   private mockTeachingMaterial(options: {
//     topic: string;
//     materialType: string;
//   }): Promise<any> {
//     return new Promise((resolve) => {
//       setTimeout(() => {
//         resolve({
//           title: `${options.materialType}: ${options.topic}`,
//           content: `Mock generated teaching material about ${options.topic}.\n\n` +
//             "This is a comprehensive guide that covers all essential aspects...",
//           sections: [
//             {
//               title: "Introduction",
//               content: `Introduction to ${options.topic}...`,
//               duration_minutes: 10,
//             },
//             {
//               title: "Main Content",
//               content: "Detailed explanation of key concepts...",
//               duration_minutes: 30,
//             },
//             {
//               title: "Activities",
//               content: "Hands-on exercises and group work...",
//               duration_minutes: 20,
//             },
//             {
//               title: "Summary",
//               content: "Key takeaways and review...",
//               duration_minutes: 10,
//             },
//           ],
//           estimated_duration_minutes: 70,
//         });
//       }, 1000);
//     });
//   }

//   private sleep(ms: number): Promise<void> {
//     return new Promise((resolve) => setTimeout(resolve, ms));
//   }
// }


// OLD VERSION BELOW FOR REFERENCE
// __________________________________________________________________________________________________________


/**
 * AI Analysis Service
 * Handles communication with Python AI API with retry, timeout, and error handling
 */

// import type { AIAnalysisRequest, AIAnalysisResponse, PythonAPIError } from "./types";
// import { AIError, TimeoutError, PythonAPIConnectionError } from "./errors";

// export class AIService {
//   private pythonApiUrl: string;
//   private timeout: number = 30000; // 30 seconds
//   private maxRetries: number = 3;
//   private useMock: boolean;

//   constructor() {
//     this.pythonApiUrl = process.env.PYTHON_API_URL || "http://localhost:8000";
//     this.useMock = (process.env.USE_MOCK_AI || "true").toLowerCase() === "true";

//     console.log("[AIService] Initialized:", {
//       pythonApiUrl: this.pythonApiUrl,
//       useMock: this.useMock,
//       timeout: this.timeout,
//       maxRetries: this.maxRetries,
//     });
//   }

//   /**
//    * Analyze a submission using Python AI API
//    * SCRUM-28.1: Main analysis method with retry and timeout
//    */
//   async analyzeSubmission(data: AIAnalysisRequest): Promise<AIAnalysisResponse> {
//     console.log("[AIService] Starting analysis:", {
//       submissionId: data.submissionId,
//       useMock: this.useMock,
//     });

//     return this.withRetry(async () => {
//       return this.withTimeout(this.callPythonAPI(data));
//     });
//   }

//   /**
//    * Call Python API endpoint
//    */
//   private async callPythonAPI(data: AIAnalysisRequest): Promise<AIAnalysisResponse> {
//     if (this.useMock) {
//       console.log("[AIService] Using MOCK AI response");
//       return this.mockAnalysis(data);
//     }

//     console.log("[AIService] Calling Python API:", this.pythonApiUrl);

//     try {
//       const response = await fetch(
//         `${this.pythonApiUrl}/api/version1/assignments/process/analyze`,
//         {
//           method: "POST",
//           headers: {
//             "Content-Type": "application/json",
//           },
//           body: JSON.stringify({
//             submission_id: data.submissionId,
//             assignment_id: data.assignmentId,
//             student_id: data.studentId,
//             content: data.content,
//           }),
//         }
//       );

//       if (!response.ok) {
//         const errorData = (await response.json().catch(() => ({}))) as PythonAPIError;
//         const errorMsg =
//           errorData.message || errorData.error || errorData.detail || `HTTP ${response.status}`;
        
//         // Throw AIError with proper statusCode - errorHandler will catch it
//         throw new AIError(
//           `Python API error: ${errorMsg}`,
//           response.status,
//           response.status >= 500 // 5xx errors are retryable
//         );
//       }

//       const result = (await response.json()) as AIAnalysisResponse;
//       console.log("[AIService] Python API success");
//       return result;
//     } catch (error) {
//       // Re-throw our custom errors as-is
//       if (error instanceof AIError) {
//         throw error;
//       }

//       // Network errors (ECONNREFUSED, etc.)
//       if (error instanceof Error && error.message.includes("fetch failed")) {
//         throw new PythonAPIConnectionError(
//           `Cannot connect to Python API at ${this.pythonApiUrl}`
//         );
//       }

//       // Wrap unknown errors
//       throw new AIError(
//         error instanceof Error ? error.message : "Unknown AI API error"
//       );
//     }
//   }

//   /**
//    * SCRUM-28.3: Timeout wrapper
//    */
//   private async withTimeout<T>(promise: Promise<T>): Promise<T> {
//     return Promise.race([
//       promise,
//       new Promise<T>((_, reject) => {
//         setTimeout(() => reject(new TimeoutError()), this.timeout);
//       }),
//     ]);
//   }

//   /**
//    * SCRUM-28.3: Retry logic with exponential backoff
//    */
//   private async withRetry<T>(fn: () => Promise<T>): Promise<T> {
//     let lastError: Error | null = null;

//     for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
//       try {
//         return await fn();
//       } catch (error) {
//         lastError = error as Error;

//         // Don't retry if error is marked as non-retryable
//         if (error instanceof AIError && !error.retryable) {
//           console.log("[AIService] Non-retryable error, aborting");
//           throw error;
//         }

//         // Don't retry on last attempt
//         if (attempt === this.maxRetries) {
//           console.log(`[AIService] Max retries (${this.maxRetries}) reached`);
//           break;
//         }

//         // Exponential backoff
//         const delayMs = Math.pow(2, attempt) * 1000;
//         console.log(
//           `[AIService] Retry ${attempt}/${this.maxRetries} after ${delayMs}ms:`,
//           error instanceof Error ? error.message : "Unknown error"
//         );
//         await this.sleep(delayMs);
//       }
//     }

//     throw lastError!;
//   }

//   /**
//    * Mock AI response for development/testing
//    */
//   private mockAnalysis(_data: AIAnalysisRequest): Promise<AIAnalysisResponse> {
//     return new Promise((resolve) => {
//       setTimeout(() => {
//         resolve({
//           score: 85,
//           feedback:
//             "Mock AI analysis - Good work! The submission demonstrates understanding of key concepts. " +
//             "Consider adding more detailed examples and improving the structure.",
//           suggestions: [
//             "Add more concrete examples",
//             "Improve overall structure and flow",
//             "Expand on the conclusion",
//           ],
//           gradingCriteria: [
//             { criterion: "Content Quality", score: 90 },
//             { criterion: "Structure", score: 80 },
//             { criterion: "Examples", score: 85 },
//           ],
//         });
//       }, 500);
//     });
//   }

//   private sleep(ms: number): Promise<void> {
//     return new Promise((resolve) => setTimeout(resolve, ms));
//   }
// }