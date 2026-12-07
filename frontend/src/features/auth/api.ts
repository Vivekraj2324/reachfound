import { apiClient } from "@/lib/apiClient";
import type { User } from "@/types";

export const authApi = {
  register: (payload: { email: string; full_name: string; password: string }) =>
    apiClient.post<{ access_token: string; user: User }>("/auth/register", payload),
  login: (payload: { email: string; password: string }) =>
    apiClient.post<{ access_token: string; user: User }>("/auth/login", payload),
  me: () => apiClient.get<User>("/auth/me"),
};

