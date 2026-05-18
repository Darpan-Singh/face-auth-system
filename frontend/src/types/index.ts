export type Role = "admin" | "employee";

export interface AuthUser {
  sub: string;          // employee UUID
  role: Role;
  email: string;
  name: string;
  exp: number;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  role: Role;
  employee_id: string;
  name: string;
  email: string;
}

export interface Employee {
  id: string;
  name: string;
  email: string;
  role: Role;
  face_registered: boolean;
  created_at: string;
}

export interface EmployeeCreate {
  name: string;
  email: string;
  password: string;
  role: Role;
}

export type LivenessChallenge = "blink" | "look_left" | "look_right" | "done";

export interface LivenessState {
  challenge: LivenessChallenge;
  blinkCount: number;
  completed: boolean;
}
