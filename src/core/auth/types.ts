export type AccessLevel = "municipality" | "school" | "teacher";

export interface AuthClaims {
  sub: string;
  roles?: string[];
  level?: AccessLevel;
  orgId?: string | null;
  schoolId?: string | null;
}

declare module "express-serve-static-core" {
  interface Request {
    auth?: AuthClaims;
  }
}