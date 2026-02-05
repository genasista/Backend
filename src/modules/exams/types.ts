export interface Exam {
  id: string;
  teacher_id: string;
  class_id: string | null;
  title: string;
  topic: string;
  difficulty: "easy" | "medium" | "hard";
  status: "draft" | "published" | "archived";
  created_at: string;
  updated_at: string;
}

export interface ExamQuestion {
  id: string;
  exam_id: string;
  question_text: string;
  question_type: "multiple_choice" | "short_answer" | "essay" | "true_false";
  options: string[] | null;
  correct_answer: string | null;
  explanation: string | null;
  points: number;
  order_index: number;
  created_at: string;
}

export interface AIGenerationRecord {
  id: string;
  exam_id: string;
  requested_count: number;
  generated_count: number;
  topic: string;
  difficulty: string;
  ai_response: any;
  created_at: string;
}