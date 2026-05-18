import axios from "axios";
import type { TokenResponse } from "../types";

const api = axios.create({ baseURL: "/api" });

// Attach JWT to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("access_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export async function loginWithPassword(
  email: string,
  password: string
): Promise<TokenResponse> {
  const { data } = await api.post<TokenResponse>("/auth/login-password", {
    email,
    password,
  });
  return data;
}

export async function loginWithFace(
  imageBase64: string,
  livenessToken: boolean
): Promise<TokenResponse> {
  const { data } = await api.post<TokenResponse>("/auth/login-face", {
    image_base64: imageBase64,
    liveness_passed: livenessToken,
  });
  return data;
}

export async function registerFace(
  employeeId: string,
  imagesBase64: string[]
): Promise<{ message: string; employee_id: string }> {
  const { data } = await api.post("/auth/register-face", {
    employee_id: employeeId,
    images_base64: imagesBase64,
  });
  return data;
}

export default api;
