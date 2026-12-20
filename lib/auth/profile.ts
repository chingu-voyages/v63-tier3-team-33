import { FULL_NAME_MAX_LENGTH } from "./rules.ts";

export const AVATAR_BUCKET = "profile-avatars";
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;

export function validateAvatar(file: { type: string; size: number }): string | undefined {
  if (file.type !== "image/png" && file.type !== "image/jpeg") return "Upload a PNG or JPEG image.";
  if (file.size > AVATAR_MAX_BYTES) return "Avatar must be 2MB or smaller.";
}

export function avatarBytesMatchType(bytes: Uint8Array, type: string): boolean {
  const signature = type === "image/png"
    ? [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
    : type === "image/jpeg" ? [0xff, 0xd8, 0xff] : [];
  return signature.length > 0 && signature.every((byte, index) => bytes[index] === byte);
}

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
