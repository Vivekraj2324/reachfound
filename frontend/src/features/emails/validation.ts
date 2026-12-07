export function validateEmailDraft(subject: string, body: string): string | null {
  if (subject.trim().length < 3) {
    return "Subject line must be at least 3 characters.";
  }
  if (body.trim().length < 20) {
    return "Email body must be at least 20 characters.";
  }
  return null;
}

export function validateTestEmailSend(input: {
  founderId: number | null;
  subject: string;
  body: string;
  confirmed: boolean;
  recipientEmail: string;
}): string | null {
  if (!input.founderId) {
    return "Please select a founder first.";
  }
  const draftErr = validateEmailDraft(input.subject, input.body);
  if (draftErr) return draftErr;
  if (!input.recipientEmail.trim()) {
    return "Registered email address is required.";
  }
  if (!input.confirmed) {
    return "Please confirm the safe test-send checkbox before sending.";
  }
  return null;
}

