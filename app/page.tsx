import Image from "next/image";
import Link from "next/link";
import { GuestButton } from "./(auth)/_components/guest-button";
import { CheckIcon } from "./(auth)/_components/icons";
import { Logo } from "./(auth)/_components/logo";
import { SiteFooter } from "./_components/site-shell";
import { Icon, type IconName } from "./_components/ui/icon";
import preview from "./app-preview.png";
import audience from "./event-audience.jpg";
import { redirect } from "next/navigation";
import { Suspense } from "react";

const features: { icon: IconName; title: string; text: string; tone: string }[] = [
  { icon: "events", title: "Create & Manage Events", text: "Plan your events with ease", tone: "bg-brand-100 text-brand-700" },
  { icon: "users", title: "Manage Attendees", text: "Track registrations and check-ins", tone: "bg-sky-100 text-sky-700" },
  { icon: "ai", title: "Get AI Insights", text: "Analyze performance with AI", tone: "bg-emerald-100 text-emerald-700" },
  { icon: "edit", title: "Generate Promotional Content", text: "Emails & social media made easy", tone: "bg-amber-100 text-amber-800" },
  { icon: "chart", title: "Compare Past Events", text: "Discover what works best", tone: "bg-fuchsia-100 text-fuchsia-700" },
];
const reasons = ["AI-powered analytics & reports", "Event comparison tools", "Easy attendee management", "Promotional source tracking", "One-click check-in", "Simple, intuitive dashboard"];
const primary = "inline-block rounded-xl bg-brand-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-brand-700";

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <Suspense fallback={<LandingPage />}>
      <OAuthRoot searchParams={searchParams} />
    </Suspense>
  );
}

async function OAuthRoot({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const params = await searchParams;
  if (params.code || params.error || params.error_code) {
    const callbackParams = new URLSearchParams();
    for (const key of ["code", "error", "error_code", "error_description", "next"] as const) {
      const value = params[key];
      if (typeof value === "string") callbackParams.set(key, value);
    }
    const query = callbackParams.toString();
    redirect(`/auth/callback${query ? `?${query}` : ""}`);
  }
  return <LandingPage />;
}

function LandingPage() {
  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-line-strong px-4 py-4 sm:px-10">
        <Logo />
        <nav aria-label="Main navigation" className="flex items-center gap-4 text-sm font-semibold text-slate-700">
          <a href="#features" className="hidden hover:text-brand-700 md:block">Features</a>
          <a href="#why" className="hidden hover:text-brand-700 md:block">Why EventPlanner</a>
          <Link href="/sign-in" className="rounded-xl border border-line-strong px-4 py-2 hover:bg-slate-50">Sign In</Link>
          <Link href="/sign-up" className="rounded-xl bg-brand-600 px-4 py-2 text-white hover:bg-brand-700">Try It Free</Link>
        </nav>
      </header>
      <main>
        <section className="bg-linear-to-br from-white via-brand-50 to-brand-100 px-4 py-14 sm:px-10 lg:py-20">
          <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[2fr_3fr]">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full bg-brand-100 px-4 py-1.5 text-xs font-semibold text-brand-700"><Icon name="ai" className="size-4" /> AI-Powered Event Management</p>
              <h1 className="mt-6 text-4xl leading-tight font-black tracking-tight text-slate-900 sm:text-5xl">Plan Smarter.<br />Host Better.<br /><span className="text-brand-600">Grow Bigger.</span></h1>
              <p className="mt-5 text-lg text-slate-600">The all-in-one AI-powered event planner to create events, manage attendees, track check-ins, and get powerful insights.</p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link href="/sign-up" className={`${primary} text-center`}>Get Started Free →</Link>
                <GuestButton className="rounded-xl border border-line-strong bg-white px-6 py-3 text-sm text-slate-800 hover:bg-slate-50" />
              </div>
            </div>
            <Image src={preview} alt="EventPlanner dashboard with event totals, turnout and quick actions" priority sizes="(min-width: 1024px) 660px, 100vw"
              className="h-auto w-full rounded-2xl border border-line-strong shadow-2xl shadow-brand-600/20" />
          </div>
        </section>
        <FeatureSections />
        <section className="bg-[#19132d] px-4 py-12 text-white sm:px-10">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6">
            <div><h2 className="text-2xl font-bold">Your next great event starts here.</h2>
              <p className="mt-2 text-sm text-slate-300">Plan smarter, bring people together, and make every event count.</p></div>
            <Link href="/sign-up" className="rounded-xl bg-white px-6 py-3 text-sm font-semibold text-brand-700 hover:bg-brand-50">Get Started Free →</Link>
          </div>
        </section>
      </main>
      <SiteFooter className="border-t border-white/15 bg-[#19132d] text-slate-300" />
    </>
  );
}

function FeatureSections() {
  return (
    <div className="mx-auto w-full max-w-6xl space-y-20 px-4 py-16 sm:px-10 xl:px-0">
      <section id="features" className="scroll-mt-6">
        <p className="text-xs font-bold tracking-widest text-brand-700 uppercase">Built for every stage</p>
        <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">One platform. Every event covered.</h2>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {features.map(({ icon, title, text, tone }) => <li key={title} className="rounded-2xl border border-line-strong bg-slate-50/60 p-5">
            <span className={`grid size-10 place-items-center rounded-xl ${tone}`}><Icon name={icon} /></span>
            <h3 className="mt-5 text-sm font-bold text-slate-900">{title}</h3>
            <p className="mt-2 text-xs text-slate-600">{text}</p></li>)}
        </ul>
      </section>
      <section id="why" className="grid scroll-mt-6 items-center gap-10 lg:grid-cols-2">
        <div>
          <p className="text-xs font-bold tracking-widest text-brand-700 uppercase">Why choose EventPlanner?</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">Everything you need for successful events</h2>
          <ul className="mt-6 grid gap-4 text-sm text-slate-700 sm:grid-cols-2">
            {reasons.map((reason) => <li key={reason} className="flex items-center gap-3">
              <span className="grid size-5 shrink-0 place-items-center rounded-full bg-brand-600 text-white"><CheckIcon className="size-3" strokeWidth={3} /></span>{reason}</li>)}
          </ul>
          <Link href="/sign-up" className={`${primary} mt-8`}>Create Your First Event →</Link>
        </div>
        <div className="relative aspect-3/2 overflow-hidden rounded-3xl bg-slate-950 shadow-xl">
          <Image src={audience} alt="Audience watching a talk at a conference" fill sizes="(min-width: 1024px) 560px, 100vw" className="object-cover" />
          <p className="absolute inset-x-0 top-0 bg-linear-to-b from-slate-950/80 to-transparent p-6 pb-12 text-right text-2xl font-bold text-white sm:p-8 sm:pb-16 sm:text-4xl">Better Events.<br />Greater Impact.</p>
        </div>
      </section>
    </div>
  );
}
