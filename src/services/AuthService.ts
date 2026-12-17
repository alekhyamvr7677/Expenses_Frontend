
import api from "./api";
import type { AuthRequest, AuthResponse } from "../types/Auth";

export const loginUser = async (data: AuthRequest) => {
  const response = await api.post<AuthResponse>(
    "/api/auth/login",
    data
  );

  if (!response.data.token) {
    throw new Error("Login response does not contain a token");
  }

  localStorage.setItem("token", response.data.token);

  return response.data;
};

export const registerUser = async (data: AuthRequest) => {
  await api.post("/api/auth/register", data);

  // Automatically log in after successful registration
  return loginUser(data);
};

export const logoutUser = () => {
  localStorage.removeItem("token");
};
