import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { ADMIN_BAN_DURATION, canManageAccount, mergeAdminAccounts, type AdminProfile, type AdminAuthUser } from "./admin-accounts.ts";

describe("admin account management", () => {
  it("prevents an admin from banning or deleting their own account", () => {
    assert.equal(canManageAccount("a0000000-0000-4000-8000-000000000001", "a0000000-0000-4000-8000-000000000001"), false);
    assert.equal(canManageAccount("a0000000-0000-4000-8000-000000000001", "a0000000-0000-4000-8000-000000000002"), true);
  });

  it("merges Auth users with profile state and keeps unknown profiles visible", () => {
    const users: AdminAuthUser[] = [
      { id: "user-1", email: "one@example.com", email_confirmed_at: "2026-01-01", banned_until: null },
      { id: "user-2", email: "two@example.com", email_confirmed_at: null, banned_until: "2099-01-01" },
    ];
    const profiles: AdminProfile[] = [
      { id: "user-1", full_name: "One", role: "manager", is_disabled: false, disabled_at: null },
    ];
    assert.deepEqual(mergeAdminAccounts(users, profiles), [
      { id: "user-1", email: "one@example.com", fullName: "One", role: "manager", isDisabled: false, disabledAt: null, emailConfirmed: true, banned: false },
      { id: "user-2", email: "two@example.com", fullName: "Unknown", role: "guest", isDisabled: true, disabledAt: null, emailConfirmed: false, banned: true },
    ]);
  });

  it("uses an explicit long ban duration", () => {
    assert.equal(ADMIN_BAN_DURATION, "876000h");
  });
});
