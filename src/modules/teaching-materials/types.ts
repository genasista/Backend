export interface TeachingMaterial {
  id: string;
  teacher_id: string;
  title: string;
  topic: string;
  material_type: "lesson_plan" | "worksheet" | "presentation" | "study_guide" | "activity";
  content: string | null;
  ai_generated: boolean;
  status: "draft" | "published" | "archived";
  created_at: string;
  updated_at: string;
}

export interface MaterialSection {
  id: string;
  material_id: string;
  title: string;
  content: string;
  duration_minutes: number | null;
  order_index: number;
  created_at: string;
}

export interface AIGenerationRecord {
  id: string;
  material_id: string;
  prompt: string;
  topic: string;
  material_type: string;
  ai_response: any;
  created_at: string;
}