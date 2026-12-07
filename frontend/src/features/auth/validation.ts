export interface AuthFormInput {
  mode: "login" | "register";
  email: string;
  fullName: string;
  password: string;
}

export function validateAuthForm(input: AuthFormInput): string | null {
  const email = input.email.trim();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return "Please enter a valid email address.";
  }
  if (input.mode === "register" && input.fullName.trim().length < 2) {
    return "Full name must be at least 2 characters.";
  }
  if (input.mode === "register" && input.password.length < 8) {
    return "Password must be at least 8 characters.";
  }
  if (input.mode === "login" && input.password.length < 1) {
    return "Please enter your password.";
  }
  return null;
}

