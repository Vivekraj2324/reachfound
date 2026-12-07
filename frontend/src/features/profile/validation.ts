const MAX_RESUME_BYTES = 5 * 1024 * 1024;

export function validateResumeFile(file: File): string | null {
  if (!file.name.toLowerCase().endsWith(".pdf")) {
    return "Please select a PDF resume file (.pdf).";
  }
  if (file.size === 0) {
    return "The selected file is empty.";
  }
  if (file.size > MAX_RESUME_BYTES) {
    return "Resume file exceeds the 5 MB limit.";
  }
  return null;
}

