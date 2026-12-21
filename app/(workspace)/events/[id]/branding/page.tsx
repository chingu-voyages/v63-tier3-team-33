import { Suspense } from "react";
import { notFound } from "next/navigation";
import { WorkspaceHeader } from "@/app/_components/workspace-header";
import { EventBrandingSkeleton } from "@/app/(workspace)/_components/page-skeletons";
import { requireUser } from "@/lib/auth/session";
import { getEvent } from "@/lib/events/data";
import { eventQrBrand } from "@/lib/qr/event-branding";
import { getRequestLocale } from "@/lib/locale/request";
import { EventBrandingForm } from "./branding-form";

export const metadata = { title: "Event QR branding" };

export default function BrandingPage({ params }: PageProps<"/events/[id]/branding">) {
  return <Suspense fallback={<EventBrandingSkeleton />}><Content params={params} /></Suspense>;
}

async function Content({ params }: Pick<PageProps<"/events/[id]/branding">, "params">) {
  const user = await requireUser("manager", "admin");
  const { id } = await params;
  const event = await getEvent(user.id, id);
  if (!event) notFound();
  const [brand, { spelling }] = await Promise.all([eventQrBrand(user.id, event), getRequestLocale()]);
  return <>
    <WorkspaceHeader fullName={user.fullName} />
    <main className="mx-auto max-w-3xl space-y-5 px-4 py-8">
      <h1 className="text-2xl font-bold text-primary">QR branding for {event.name}</h1>
      <EventBrandingForm eventId={id} brand={brand} hasColors={!!event.qr_primary_color || !!event.qr_secondary_color} hasLogo={!!event.qr_logo_path} spelling={spelling} />
    </main>
  </>;
}
