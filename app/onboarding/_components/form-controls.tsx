import type { ReactNode } from "react";

export const controlClass =
  "block w-full rounded-xl border border-slate-200 bg-white text-sm text-slate-900 shadow-xs transition-colors " +
  "placeholder:text-slate-400 focus:border-brand-600 focus:outline-none focus:ring-4 focus:ring-brand-600/15 " +
  "aria-invalid:border-red-400 aria-invalid:focus:ring-red-500/15";

export function Label({ htmlFor, required, children }: { htmlFor: string; required?: boolean; children: ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-semibold text-slate-800">
      {children}
      {required ? (
        <span aria-hidden="true" className="text-red-500">
          {" "}
          *
        </span>
      ) : (
        <span className="font-normal text-slate-400"> (Optional)</span>
      )}
    </label>
  );
}

export function describedBy(...ids: (string | false | undefined)[]) {
  return ids.filter(Boolean).join(" ") || undefined;
}
