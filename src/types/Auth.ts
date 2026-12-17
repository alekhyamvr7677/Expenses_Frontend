
export interface AuthRequest {
  username: string;
  password: string;
}

export interface AuthResponse {
  userId: number;
  username: string;
  active: boolean;
  message: string;
  token?: string;
}
