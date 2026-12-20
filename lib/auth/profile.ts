import { FULL_NAME_MAX_LENGTH } from "./rules.ts";

export function validateProfile(fullName: string, avatarUrl: string): string | undefined {
  if (!fullName || fullName.length > FULL_NAME_MAX_LENGTH) {
    return `Display name must be between 1 and ${FULL_NAME_MAX_LENGTH} characters.`;
  }
  if (avatarUrl) {
    if (avatarUrl.length > 2048) return "Avatar URL must be 2048 characters or fewer.";
    try {
      const url = new URL(avatarUrl);
      if (url.protocol !== "https:" || !url.hostname || url.username || url.password) throw new Error();
    } catch {
      return "Enter a valid HTTPS avatar URL.";
    }
  }
}
