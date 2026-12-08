import type { Session } from "../models/Session";

export interface AuthRepository {
  login: (email: string, password: string) => Promise<Session>;
  logout: () => Promise<void>;
}
