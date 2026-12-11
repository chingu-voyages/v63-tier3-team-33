import type { ReactNode } from "react";

type IconBadgeProps = {
  children: ReactNode;
  size?: "sm" | "md" | "lg";
  tone?: "brand" | "blue" | "gradient";
};

const sizes = {
  sm: "size-8 rounded-xl",
  md: "size-12 rounded-2xl",
  lg: "size-10 rounded-xl",
};

const tones = {
  brand: "border border-brand-100 bg-brand-50 text-brand-600 shadow-xs",
  blue: "border border-blue-100 bg-blue-50 text-blue-600",
  gradient:
    "border border-transparent bg-linear-to-br from-brand-500 to-indigo-500 text-white shadow-lg shadow-brand-500/25",
};

export function IconBadge({
  children,
  size = "md",
  tone = "brand",
}: IconBadgeProps) {
  return (
    <span className={`flex shrink-0 items-center justify-center ${sizes[size]} ${tones[tone]}`}>
      {children}
    </span>
  );
}
