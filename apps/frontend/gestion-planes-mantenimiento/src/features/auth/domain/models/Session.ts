import type { SessionUser } from "./SessionUser";

export interface Session {
  user: SessionUser;
  issuedAt: string;
  expiresAt: string;
}
