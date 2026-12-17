export type SecurityMode = 'vulnerable' | 'secure';

export type AppPage = 'login' | 'directory' | 'register' | 'guide';

export interface UserRecord {
  id: number | string;
  username: string;
  full_name: string;
  email: string;
  department: string;
  role: string;
  joined_year: number | string;
  status: string;
  bio: string;
  student_code: string;
}

export interface QueryTrace {
  mode: SecurityMode;
  sqlPreview: string;
  boundParams?: string[];
  rowCount: number;
  executionMs: number;
  injectionDetected: boolean;
  sqlError?: string;
}

export interface LoginResponse {
  ok: boolean;
  message: string;
  token?: string;
  user?: UserRecord;
  matchedUsers?: UserRecord[];
  trace: QueryTrace;
}

export interface SearchResponse {
  ok: boolean;
  message: string;
  users: UserRecord[];
  trace: QueryTrace;
}

export interface RegisterResponse {
  ok: boolean;
  message: string;
  user?: UserRecord;
  token?: string;
  trace?: QueryTrace;
}
