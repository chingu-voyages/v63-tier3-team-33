"use client";

import { useActionState } from "react";
import type { AdminAccount } from "@/lib/auth/admin-accounts";
import { banAccount, deleteAccount, unbanAccount, type AdminAccountState } from "./actions";

export function AdminAccountTable({ accounts, currentUserId }: { accounts: AdminAccount[]; currentUserId: string }) {
  const [banState, banAction] = useActionState<AdminAccountState, FormData>(banAccount, {});
  const [unbanState, unbanAction] = useActionState<AdminAccountState, FormData>(unbanAccount, {});
  const [deleteState, deleteAction] = useActionState<AdminAccountState, FormData>(deleteAccount, {});
  const message = banState.notice ?? banState.error ?? unbanState.notice ?? unbanState.error ?? deleteState.notice ?? deleteState.error;
  return (
    <div className="space-y-3">
      {message && <p role="status" className="rounded-lg border border-line-strong bg-white px-4 py-3 text-sm text-slate-700">{message}</p>}
      <div className="overflow-x-auto rounded-2xl border border-line-strong bg-white">
      <table className="w-full min-w-[760px] text-left text-sm">
        <thead className="border-b border-line-strong bg-slate-50 text-slate-600">
          <tr>
            <th className="px-4 py-3">Account</th>
            <th className="px-4 py-3">Role</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3">Actions</th>
          </tr>
        </thead>
        <tbody>
          {accounts.map((account) => (
            <tr key={account.id} className="border-b border-line-strong last:border-0">
              <td className="px-4 py-4">
                <p className="font-semibold text-primary">{account.fullName}</p>
                <p className="mt-0.5 text-xs text-slate-500">{account.email || "No email"}</p>
              </td>
              <td className="px-4 py-4 capitalize">{account.role}</td>
              <td className="px-4 py-4">
                {account.banned || account.isDisabled ? (
                  <span className="rounded-full bg-red-50 px-2 py-1 text-xs font-bold text-red-700">Banned or disabled</span>
                ) : (
                  <span className="rounded-full bg-emerald-50 px-2 py-1 text-xs font-bold text-emerald-700">Active</span>
                )}
              </td>
              <td className="px-4 py-4">
                {account.id === currentUserId ? (
                  <span className="text-xs font-bold text-slate-500">Your account</span>
                ) : (
                <div className="flex flex-wrap gap-2">
                  {account.banned || account.isDisabled ? (
                    <form action={unbanAction}>
                      <input type="hidden" name="accountId" value={account.id} />
                      <button type="submit" className="rounded-lg border border-emerald-200 px-3 py-2 font-bold text-emerald-700 hover:bg-emerald-50">Restore</button>
                    </form>
                  ) : (
                    <form action={banAction}>
                      <input type="hidden" name="accountId" value={account.id} />
                      <button type="submit" className="rounded-lg border border-red-200 px-3 py-2 font-bold text-red-700 hover:bg-red-50">Ban</button>
                    </form>
                  )}
                  <form action={deleteAction}>
                    <input type="hidden" name="accountId" value={account.id} />
                    <input name="confirmation" aria-label={`Type DELETE to delete ${account.fullName}`} placeholder="Type DELETE" className="mr-2 w-28 rounded-lg border border-line-strong px-2 py-2" />
                    <button type="submit" className="rounded-lg border border-red-300 px-3 py-2 font-bold text-red-700 hover:bg-red-50">Delete</button>
                  </form>
                </div>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </div>
  );
}
