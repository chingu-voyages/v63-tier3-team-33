import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { deleteAccountData, type AccountDeletionStore } from "./account-deletion.ts";

describe("deleteAccountData", () => {
  it("lists both buckets, removes files, then deletes the user", async () => {
    const calls: string[] = [];
    const store: AccountDeletionStore = {
      async list(bucket) {
        calls.push(`list:${bucket}`);
        return bucket === "profile-avatars" ? [{ id: "1", name: "avatar.png" }] : [{ id: "2", name: "logo.png" }];
      },
      async remove(bucket, paths) { calls.push(`remove:${bucket}:${paths.join(",")}`); return true; },
      async deleteUser(id) { calls.push(`delete:${id}`); return true; },
    };
    assert.deepEqual(await deleteAccountData(store, "owner"), { ok: true });
    assert.deepEqual(calls, [
      "list:profile-avatars", "list:organisation-logos",
      "remove:profile-avatars:owner/avatar.png", "remove:organisation-logos:owner/logo.png", "delete:owner",
    ]);
  });

  it("lists every page before deleting files", async () => {
    const offsets: number[] = [];
    const removed: number[] = [];
    const store: AccountDeletionStore = {
      async list(bucket, _owner, offset) {
        if (bucket !== "profile-avatars") return [];
        offsets.push(offset);
        return Array.from({ length: offset === 0 ? 100 : 1 }, (_, index) => ({ id: `${offset + index}`, name: `${offset + index}.png` }));
      },
      async remove(_bucket, paths) { removed.push(paths.length); return true; },
      async deleteUser() { return true; },
    };
    assert.deepEqual(await deleteAccountData(store, "owner"), { ok: true });
    assert.deepEqual(offsets, [0, 100]);
    assert.deepEqual(removed, [100, 1]);
  });

  it("does not delete the account when listing or cleanup fails", async () => {
    let deleted = false;
    const store: AccountDeletionStore = {
      async list() { return null; },
      async remove() { return false; },
      async deleteUser() { deleted = true; return true; },
    };
    assert.deepEqual(await deleteAccountData(store, "owner"), { ok: false, reason: "list" });
    store.list = async () => [{ id: null, name: "nested" }];
    assert.deepEqual(await deleteAccountData(store, "owner"), { ok: false, reason: "folder" });
    store.list = async () => [{ id: "1", name: "image.png" }];
    assert.deepEqual(await deleteAccountData(store, "owner"), { ok: false, reason: "cleanup" });
    assert.equal(deleted, false);
  });

  it("reports an account deletion failure after cleanup", async () => {
    const store: AccountDeletionStore = {
      async list() { return []; },
      async remove() { return true; },
      async deleteUser() { return false; },
    };
    assert.deepEqual(await deleteAccountData(store, "owner"), { ok: false, reason: "delete" });
  });
});
