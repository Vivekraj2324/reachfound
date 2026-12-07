import { authApi } from "@/features/auth/api";
import { emailsApi } from "@/features/emails/api";
import { foundersApi } from "@/features/founders/api";
import { matchingApi } from "@/features/matching/api";
import { outreachApi } from "@/features/outreach/api";
import { profileApi } from "@/features/profile/api";
import { startupsApi } from "@/features/startups/api";

export { ApiError, getToken, setToken } from "@/lib/apiClient";

export const api = {
  ...authApi,
  ...profileApi,
  ...startupsApi,
  ...foundersApi,
  ...matchingApi,
  ...emailsApi,
  ...outreachApi,
};
