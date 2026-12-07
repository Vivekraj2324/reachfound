import { apiClient } from "@/lib/apiClient";
import type { CandidateProfile, ResumeUploadResponse } from "@/types";

export const profileApi = {
  getProfile: () => apiClient.get<CandidateProfile>("/profile"),
  updateProfile: (payload: Partial<CandidateProfile>) =>
    apiClient.put<CandidateProfile>("/profile", payload),
  uploadResume: (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    return apiClient.post<ResumeUploadResponse>("/profile/resume", fd);
  },
};

