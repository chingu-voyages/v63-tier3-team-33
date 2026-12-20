import { LOGO_BUCKET } from "../onboarding/branding-rules.ts";
import { AVATAR_BUCKET } from "./profile.ts";

type Bucket = typeof LOGO_BUCKET | typeof AVATAR_BUCKET;
type StoredFile = { name: string; id: string | null };

export type AccountDeletionStore = {
  list(bucket: Bucket, ownerId: string, offset: number, limit: number): Promise<StoredFile[] | null>;
  remove(bucket: Bucket, paths: string[]): Promise<boolean>;
  deleteUser(ownerId: string): Promise<boolean>;
};

export type AccountDeletionResult =
  | { ok: true }
  | { ok: false; reason: "list" | "folder" | "cleanup" | "delete" };

export async function deleteAccountData(store: AccountDeletionStore, ownerId: string): Promise<AccountDeletionResult> {
  const batches: { bucket: Bucket; paths: string[] }[] = [];
  const limit = 100;
  for (const bucket of [AVATAR_BUCKET, LOGO_BUCKET] as const) {
    let offset = 0;
    for (;;) {
      const entries = await store.list(bucket, ownerId, offset, limit);
      if (!entries) return { ok: false, reason: "list" };
      if (entries.some((entry) => !entry.id || !entry.name || entry.name.includes("/"))) {
        return { ok: false, reason: "folder" };
      }
      if (entries.length) batches.push({ bucket, paths: entries.map((entry) => `${ownerId}/${entry.name}`) });
      if (entries.length < limit) break;
      offset += entries.length;
    }
  }
  for (const batch of batches) {
    if (!(await store.remove(batch.bucket, batch.paths))) return { ok: false, reason: "cleanup" };
  }
  return (await store.deleteUser(ownerId)) ? { ok: true } : { ok: false, reason: "delete" };
}
