import type { ReactNode } from "react";

/** A pulsing placeholder block. Size it with `className`. */
export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`bg-slate-200 motion-safe:animate-pulse ${className.includes("rounded") ? "" : "rounded-lg"} ${className}`} />;
}

/** Announces loading once and hides the placeholder shapes from screen readers. */
export function LoadingRegion({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <div role="status" className={className}>
      <span className="sr-only">{label}</span>
      <div aria-hidden="true">{children}</div>
    </div>
  );
}

export function FieldsSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <LoadingRegion label="Loading form">
      <div className="space-y-5">
        {Array.from({ length: rows }, (_, row) => <div key={row} className="space-y-2">
          <Skeleton className="h-4 w-32" /><Skeleton className="h-11 rounded-xl" /></div>)}
        <Skeleton className="ml-auto h-11 w-40 rounded-xl" />
      </div>
    </LoadingRegion>
  );
}

export function TextSkeleton() {
  return <div className="space-y-2.5"><Skeleton className="h-4 w-1/3" /><Skeleton className="h-3" /><Skeleton className="h-3" /><Skeleton className="h-3 w-2/3" /></div>;
}
