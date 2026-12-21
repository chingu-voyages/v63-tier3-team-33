import type { ReactNode } from "react";
import { LoadingRegion, Skeleton, TextSkeleton } from "@/app/_components/ui/skeleton";

// Each skeleton follows its page's layout so content doesn't jump when it loads.
const card = "rounded-2xl border border-line-strong bg-white p-5 shadow-sm";
const list = (length: number) => Array.from({ length }, (_, index) => index);

function Page({ label, width, children }: { label: string; width: string; children: ReactNode }) {
  return (
    <LoadingRegion label={label}>
      <div className="flex min-h-24 items-center justify-between border-b border-slate-200 px-6 py-5 md:px-8">
        <div className="space-y-2"><Skeleton className="h-7 w-56" /><Skeleton className="h-4 w-44" /></div>
        <Skeleton className="hidden size-10 rounded-full sm:block" />
      </div>
      <div className={`mx-auto w-full space-y-6 px-4 py-8 md:px-8 ${width}`}>{children}</div>
    </LoadingRegion>
  );
}

const Heading = () => <div className="flex flex-wrap items-center justify-between gap-4">
  <div className="space-y-2"><Skeleton className="h-8 w-40" /><Skeleton className="h-4 w-56" /></div><Skeleton className="h-10 w-36 rounded-xl" /></div>;
const Stats = () => <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
  {list(4).map((item) => <div key={item} className={`${card} sm:flex sm:items-center sm:gap-4`}><Skeleton className="size-10 shrink-0 rounded-xl" />
    <div className="mt-3 flex-1 space-y-2 sm:mt-0"><Skeleton className="h-6 w-12" /><Skeleton className="h-3 max-w-20" /></div></div>)}</div>;
const EventRows = () => <div className="space-y-3">
  {list(3).map((item) => <div key={item} className={`${card} flex items-center justify-between gap-6`}>
    <div className="flex-1 space-y-2"><Skeleton className="h-5 max-w-48" /><Skeleton className="h-4 max-w-72" /></div><Skeleton className="h-4 w-20" /></div>)}</div>;

export const DashboardSkeleton = () => <Page label="Loading dashboard" width="max-w-5xl"><Heading /><Stats />
  <div className="grid gap-4 lg:grid-cols-3"><div className={`${card} lg:col-span-2`}><TextSkeleton /></div><Skeleton className="h-44 rounded-2xl" /></div><EventRows /></Page>;

export const EventsSkeleton = () => <Page label="Loading events" width="max-w-none"><Heading /><Stats /><Skeleton className="h-11 rounded-xl" /><EventRows /></Page>;

export const CompareSkeleton = () => <Page label="Loading event comparison" width="max-w-6xl"><Heading />
  <div className={`${card} space-y-4`}>{list(3).map((item) => <Skeleton key={item} className="h-14 rounded-xl" />)}</div></Page>;

export const EventFormSkeleton = () => <Page label="Loading event form" width="max-w-3xl"><Heading />
  <div className={`${card} space-y-5 sm:p-8`}>{list(5).map((item) => <div key={item} className="space-y-2"><Skeleton className="h-4 w-28" /><Skeleton className="h-11 rounded-xl" /></div>)}</div></Page>;

const Field = () => <div className="space-y-2"><Skeleton className="h-4 w-28" /><Skeleton className="h-10 rounded-xl" /></div>;
const FormCard = ({ fields }: { fields: number }) => <div className={`${card} space-y-4 p-6`}><Skeleton className="h-6 w-36" />
  {list(fields).map((item) => <Field key={item} />)}<Skeleton className="h-10 w-32 rounded-xl" /></div>;
const PageTitle = () => <div className="space-y-2"><Skeleton className="h-8 w-56" /><Skeleton className="h-4 w-72 max-w-full" /></div>;
const BackLink = () => <Skeleton className="h-4 w-36" />;
const QrCard = ({ lines = 1 }: { lines?: number }) => <div className={`${card} space-y-4 p-6`}><Skeleton className="h-8 w-2/3" />
  {list(lines).map((item) => <Skeleton key={item} className="h-4" />)}<Skeleton className="mx-auto size-56 rounded-xl" /><Skeleton className="mx-auto h-10 w-40 rounded-xl" /></div>;

export const SettingsSkeleton = () => <Page label="Loading settings" width="max-w-3xl"><PageTitle />
  <FormCard fields={3} /><FormCard fields={1} />
  {list(2).map((item) => <div key={item} className={`${card} space-y-3 p-6`}><Skeleton className="h-6 w-36" /><Skeleton className="h-4 w-64 max-w-full" /></div>)}</Page>;

export const AccountsSkeleton = () => <Page label="Loading accounts" width="max-w-6xl"><PageTitle />
  <div className="overflow-hidden rounded-2xl border border-line-strong bg-white"><Skeleton className="h-11 rounded-none" />
    {list(5).map((item) => <div key={item} className="grid grid-cols-[2fr_1fr_1fr_2fr] items-center gap-4 border-t border-line-strong px-4 py-4">
      <div className="space-y-2"><Skeleton className="h-4 w-36" /><Skeleton className="h-3 w-48 max-w-full" /></div>
      <Skeleton className="h-4 w-16" /><Skeleton className="h-6 w-16 rounded-full" /><Skeleton className="h-9 w-40 rounded-lg" /></div>)}</div></Page>;

export const TicketSkeleton = () => <Page label="Loading ticket" width="max-w-3xl"><BackLink /><QrCard lines={2} /></Page>;

export const InviteSkeleton = () => <Page label="Loading invite" width="max-w-3xl"><BackLink /><QrCard lines={3} /></Page>;

export const ScannerSkeleton = () => <Page label="Loading scanner" width="max-w-3xl"><BackLink />
  <div className={`${card} space-y-4 p-6`}><Skeleton className="h-8 w-2/3" /><Skeleton className="aspect-video rounded-xl" /><Skeleton className="h-10 w-40 rounded-xl" /></div></Page>;

export const EventBrandingSkeleton = () => <Page label="Loading QR branding" width="max-w-3xl"><Skeleton className="h-8 w-2/3" />
  <div className={`${card} space-y-5 p-6`}><Skeleton className="h-4" /><Skeleton className="h-24 w-48 rounded-xl" /><Field />
    <Skeleton className="h-4 w-48" /><div className="grid gap-4 sm:grid-cols-2"><Field /><Field /></div>
    <div className="flex justify-end gap-3"><Skeleton className="h-10 w-24 rounded-xl" /><Skeleton className="h-10 w-40 rounded-xl" /></div></div></Page>;

export const EventDetailsSkeleton = () => <Page label="Loading event details" width="max-w-3xl"><Skeleton className="h-4 w-36" />
  <div className={`${card} space-y-6 sm:p-8`}><Heading /><div className="grid gap-5 sm:grid-cols-2">{list(4).map((item) => <div key={item} className="space-y-2"><Skeleton className="h-4 w-24" /><Skeleton className="h-4 w-32" /></div>)}</div></div>
  <Skeleton className="h-11 rounded-xl" /><div className={`${card} space-y-4`}>{list(4).map((item) => <Skeleton key={item} className="h-10" />)}</div></Page>;
