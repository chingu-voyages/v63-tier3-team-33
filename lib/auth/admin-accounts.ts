export const ADMIN_BAN_DURATION = "876000h";

export type AdminAuthUser = {
  id: string;
  email?: string;
  email_confirmed_at?: string | null;
  banned_until?: string | null;
};

export type AdminProfile = {
  id: string;
  full_name: string;
  role: "admin" | "manager" | "guest";
  is_disabled: boolean;
  disabled_at: string | null;
};

export type AdminAccount = {
  id: string;
  email: string;
  fullName: string;
  role: "admin" | "manager" | "guest";
  isDisabled: boolean;
  disabledAt: string | null;
  emailConfirmed: boolean;
  banned: boolean;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isAccountId(value: string): boolean {
  return UUID.test(value);
}

export function canManageAccount(adminId: string, targetId: string): boolean {
  return isAccountId(targetId) && adminId !== targetId;
}

export function mergeAdminAccounts(users: AdminAuthUser[], profiles: AdminProfile[]): AdminAccount[] {
  const byId = new Map(profiles.map((profile) => [profile.id, profile]));
  return users.map((user) => {
    const profile = byId.get(user.id);
    const banned = !!user.banned_until && user.banned_until !== "none";
    return {
      id: user.id,
      email: user.email ?? "",
      fullName: profile?.full_name ?? "Unknown",
      role: profile?.role ?? "guest",
      isDisabled: profile?.is_disabled ?? banned,
      disabledAt: profile?.disabled_at ?? null,
      emailConfirmed: !!user.email_confirmed_at,
      banned,
    };
  }).sort((a, b) => a.fullName.localeCompare(b.fullName));
}
