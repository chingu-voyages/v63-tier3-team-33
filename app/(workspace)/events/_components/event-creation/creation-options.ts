import type { IconName } from "@/app/_components/ui/icon";

export type CreationMethod = "ai" | "manual";

type OptionIcon = {
  name: IconName;
  className?: string;
  strokeColor?: string;
  strokeWidth?: number;
};

export type EventCreationOption = {
  method: CreationMethod;
  badge: string;
  badgeIcon?: OptionIcon;
  title: string;
  description: string;
  icon: OptionIcon;
  features: string[];
  button: {
    label: string;
    ariaLabel: string;
    variant: "gradient" | "secondary";
    icon: OptionIcon;
  };
};

export const eventCreationOptions: EventCreationOption[] = [
  {
    method: "ai",
    badge: "Popular \u2022 3x faster",
    badgeIcon: {
      name: "bolt",
      className: "size-3.5 text-yellow-300",
      strokeColor: "#fb923c",
      strokeWidth: 1.1,
    },
    title: "Generate with AI Assistant",
    description:
      "Describe your event in plain words. AI builds the draft in seconds.",
    icon: { name: "ai", className: "size-6", strokeWidth: 2.4 },
    features: [
      "Instant agenda & schedule",
      "Smart ticket pricing",
      "Auto-generated promo copy",
      "Fully customizable",
    ],
    button: {
      label: "Continue with AI",
      ariaLabel: "Continue with AI Assistant",
      variant: "gradient",
      icon: {
        name: "sparkles",
        className: "size-4 text-yellow-300",
        strokeColor: "#fb923c",
        strokeWidth: 1.1,
      },
    },
  },
  {
    method: "manual",
    badge: "Full manual control",
    title: "Custom Step-by-Step Setup",
    description: "Build manually with complete control over every detail.",
    icon: { name: "edit", className: "size-6", strokeWidth: 2.4 },
    features: [
      "Full parameter control",
      "Custom registration forms",
      "Multi-ticket categories",
      "Live responsive preview",
    ],
    button: {
      label: "Start from Scratch",
      ariaLabel: "Start from scratch",
      variant: "secondary",
      icon: { name: "arrow-right", className: "size-4" },
    },
  },
];
