import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
  variant?: "primary" | "secondary" | "gradient";
  size?: "sm" | "md";
  fullWidth?: boolean;
};

const variants = {
  primary:
    "rounded-xl bg-brand-600 text-white shadow-[0_10px_15px_-3px_rgb(124_58_237/0.3),0_4px_6px_-4px_rgb(124_58_237/0.3)] hover:bg-brand-700",
  secondary:
    "rounded-xl border border-slate-200 bg-white text-slate-700 hover:border-brand-300 hover:bg-brand-50",
  gradient:
    "rounded-lg bg-linear-to-r from-brand-deep to-brand-600 text-white shadow-[0_10px_15px_-3px_rgb(124_58_237/0.3),0_4px_6px_-4px_rgb(124_58_237/0.3)] hover:brightness-110",
};

const sizes = {
  sm: "h-10 px-4 text-sm",
  md: "h-12 px-4 text-base",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    children,
    variant = "primary",
    size = "md",
    fullWidth = false,
    className = "",
    type = "button",
    ...props
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={`group inline-flex items-center justify-center gap-2 font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:cursor-not-allowed disabled:opacity-60 ${fullWidth ? "w-full" : ""} ${sizes[size]} ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
});
