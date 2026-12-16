import type { SessionUser } from "#/shared/domain/auth/SessionUser";

export interface Session {
  user: SessionUser;
  issuedAt: string;
  expiresAt: string;
}
