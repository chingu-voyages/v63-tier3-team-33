export function BarChart({ title, bars }: { title: string; bars: { label: string; value?: number }[] }) {
  const shown = bars.flatMap(({ label, value }) => value === undefined ? [] : [{ label, value }]);
  const max = Math.max(1, ...shown.map(({ value }) => value));
  return (
    <section className="rounded-2xl border border-line-strong bg-white p-4 shadow-sm">
      <h4 className="text-sm font-bold text-primary">{title}</h4>
      {shown.length ? <dl className="mt-3 space-y-3 text-xs">
        {shown.map(({ label, value }) => <div key={label}>
          <div className="flex justify-between gap-3"><dt className="text-slate-600">{label}</dt>
            <dd className="font-bold text-primary tabular-nums">{value.toLocaleString("en-US")}</dd></div>
          <div aria-hidden="true" className="mt-1.5 h-2 rounded-r bg-brand-600" style={{ width: `${(value / max) * 100}%` }} />
        </div>)}
      </dl> : <p className="mt-2 text-sm text-primary-light">No data provided.</p>}
    </section>
  );
}
