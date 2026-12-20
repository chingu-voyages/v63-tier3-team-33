const steps = ["Email", "Verify code", "New password"];

/** Progress through the password reset screens. `current` starts at 1. */
export function ResetSteps({ current }: { current: 1 | 2 | 3 }) {
  return (
    <ol aria-label="Password reset progress" className="grid grid-cols-3 gap-2 text-xs font-semibold">
      {steps.map((step, index) => (
        <li key={step} aria-current={index + 1 === current ? "step" : undefined}
          className={`border-t-4 pt-2 ${index < current ? "border-brand-600 text-brand-700" : "border-brand-200 text-slate-600"}`}>
          {index + 1}. {step}
        </li>
      ))}
    </ol>
  );
}
