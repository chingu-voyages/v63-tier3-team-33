import { EyeIcon } from "@/app/(auth)/_components/icons";
import { readableTextColor } from "@/lib/onboarding/branding-rules";

type Props = {
  brandName: string;
  logoUrl: string | null;
  primary: string;
  secondary: string;
  fontFamily: string;
};

const SAMPLE_EVENTS = [
  { title: "Founders Meetup", date: "Mar 12" },
  { title: "Design Summit", date: "Apr 02" },
  { title: "Community Gala", date: "May 20" },
];

export function BrandPreview({ brandName, logoUrl, primary, secondary, fontFamily }: Props) {
  const name = brandName || "Your Brand";
  const onPrimary = readableTextColor(primary);
  const primaryStyle = { background: primary, color: onPrimary };

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
      <p className="mb-3 flex items-center gap-2 text-xs font-semibold tracking-wider text-slate-500 uppercase">
        <EyeIcon className="size-4 text-brand-600" />
        Live preview
      </p>

      <div aria-hidden="true" style={{ fontFamily }} className="@container overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center gap-2 border-b border-slate-100 px-3 py-2.5">
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- next/image can't load blob: URLs from the file picker
            <img src={logoUrl} alt="" className="size-7 rounded-md object-contain" />
          ) : (
            <span className="flex size-7 items-center justify-center rounded-md text-xs font-bold" style={primaryStyle}>
              {name[0].toUpperCase()}
            </span>
          )}
          <span className="min-w-0 flex-1 truncate text-sm font-bold text-slate-900">{name}</span>
          <span className="hidden gap-3 text-[11px] text-slate-500 @sm:flex">
            <span>Events</span>
            <span>About</span>
            <span>Contact</span>
          </span>
          <span className="rounded-md px-2.5 py-1 text-[11px] font-semibold" style={primaryStyle}>
            Register
          </span>
        </div>

        <div className="px-4 py-6" style={{ background: `color-mix(in srgb, ${secondary} 25%, white)` }}>
          <p className="text-lg leading-tight font-bold text-slate-900">
            Amazing Events.
            <br />
            Bigger Impact.
          </p>
          <p className="mt-1 text-xs text-slate-600">Join us for inspiring events, powerful connections, and lasting impact.</p>
          <span className="mt-3 inline-flex rounded-md px-3 py-1.5 text-xs font-semibold" style={primaryStyle}>
            Explore Events →
          </span>
        </div>

        <div className="px-4 py-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-900">Upcoming Events</span>
            <span className="font-semibold" style={{ color: primary }}>
              View All →
            </span>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {SAMPLE_EVENTS.map((event, index) => (
              <div key={event.title}>
                <div
                  className="h-12 rounded-md"
                  style={{ background: `color-mix(in srgb, ${secondary} ${100 - index * 30}%, ${primary})` }}
                />
                <p className="mt-1 truncate text-[10px] font-semibold text-slate-800">{event.title}</p>
                <p className="text-[10px] text-slate-500">{event.date}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
