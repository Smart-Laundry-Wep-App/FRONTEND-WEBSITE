import type { NextRequest } from "next/server";

export type AppRole = "ADMIN" | "USER";

export interface AuthenticatedUserContext {
  userId: string;
  email: string;
  name?: string;
  role: string;
  normalizedRole: AppRole;
}

export interface AugmentedNextRequest extends NextRequest {
  user?: AuthenticatedUserContext;
  role?: AppRole;
}

declare global {
  interface Request {
    user?: AuthenticatedUserContext;
    role?: AppRole;
  }
}

export {};
