export const EVENT_CATEGORIES = [
  { value: "conference", label: "Conference" },
  { value: "workshop", label: "Workshop" },
  { value: "webinar", label: "Webinar" },
  { value: "networking", label: "Networking" },
  { value: "trade_show", label: "Trade Show" },
  { value: "seminar", label: "Seminar" },
  { value: "other", label: "Other" },
] as const;

export const CURRENCIES = [
  { code: "NGN", symbol: "₦", label: "Nigerian Naira" },
  { code: "USD", symbol: "$", label: "US Dollar" },
  { code: "EUR", symbol: "€", label: "Euro" },
  { code: "GBP", symbol: "£", label: "British Pound" },
  { code: "CAD", symbol: "CA$", label: "Canadian Dollar" },
  { code: "AUD", symbol: "A$", label: "Australian Dollar" },
  { code: "GHS", symbol: "₵", label: "Ghanaian Cedi" },
  { code: "KES", symbol: "KSh", label: "Kenyan Shilling" },
  { code: "ZAR", symbol: "R", label: "South African Rand" },
  { code: "INR", symbol: "₹", label: "Indian Rupee" },
  { code: "JPY", symbol: "¥", label: "Japanese Yen" },
] as const;

export const TIMEZONES = [
  { value: "UTC", label: "Coordinated Universal Time (UTC)" },
  { value: "Africa/Lagos", label: "West Africa Time (Lagos)" },
  { value: "Africa/Accra", label: "Greenwich Mean Time (Accra)" },
  { value: "Africa/Cairo", label: "Eastern European Time (Cairo)" },
  { value: "Africa/Johannesburg", label: "South Africa Time (Johannesburg)" },
  { value: "Africa/Nairobi", label: "East Africa Time (Nairobi)" },
  { value: "Europe/London", label: "UK Time (London)" },
  { value: "Europe/Paris", label: "Central European Time (Paris)" },
  { value: "Europe/Berlin", label: "Central European Time (Berlin)" },
  { value: "Europe/Istanbul", label: "Turkey Time (Istanbul)" },
  { value: "Asia/Dubai", label: "Gulf Time (Dubai)" },
  { value: "Asia/Kolkata", label: "India Time (Kolkata)" },
  { value: "Asia/Singapore", label: "Singapore Time (Singapore)" },
  { value: "Asia/Tokyo", label: "Japan Time (Tokyo)" },
  { value: "Australia/Sydney", label: "Australian Eastern Time (Sydney)" },
  { value: "America/Sao_Paulo", label: "Brasília Time (São Paulo)" },
  { value: "America/New_York", label: "Eastern Time (New York)" },
  { value: "America/Toronto", label: "Eastern Time (Toronto)" },
  { value: "America/Chicago", label: "Central Time (Chicago)" },
  { value: "America/Denver", label: "Mountain Time (Denver)" },
  { value: "America/Los_Angeles", label: "Pacific Time (Los Angeles)" },
] as const;

export const REGISTRATION_MODES = [
  { value: "open", label: "Open Registration", description: "Guests can find your upcoming events and register themselves." },
  { value: "invite_only", label: "Invite Only", description: "Only guests you add to the attendee list can attend." },
] as const;

// AC5: SMS needs a phone number and an SMS provider, which a later ticket adds.
export const SMS_AVAILABLE = false;

export type EventSettingsInput = {
  categories: string[];
  currency: string;
  defaultTicketPrice: string;
  timezone: string;
  emailNotifications: boolean;
  eventReminders: boolean;
  smsNotifications: boolean;
  registration: string;
  qrCheckIn: boolean;
  trackSources: boolean;
};

export type EventSettingsErrors = Partial<Record<keyof EventSettingsInput, string>>;

export const DEFAULT_EVENT_SETTINGS: EventSettingsInput = {
  categories: ["conference"],
  currency: "USD",
  defaultTicketPrice: "0.00",
  timezone: "UTC",
  emailNotifications: true,
  eventReminders: true,
  smsNotifications: false,
  registration: "open",
  qrCheckIn: true,
  trackSources: true,
};

export const EVENT_SETTINGS_MESSAGES = {
  categoriesMissing: "Select at least one event category.",
  currencyInvalid: "Select a currency.",
  priceInvalid: "Enter a price of 0 or more, like 25.00.",
  timezoneInvalid: "Select a timezone.",
  registrationMissing: "Choose how attendees register.",
  saveFailed: "We couldn't save your event settings. Please try again.",
} as const;

const EURO_ZONES = ["Paris", "Berlin", "Madrid", "Rome", "Amsterdam", "Dublin", "Brussels", "Lisbon", "Vienna"];

const CURRENCY_BY_ZONE: Record<string, string> = {
  "Africa/Lagos": "NGN",
  "Africa/Accra": "GHS",
  "Africa/Nairobi": "KES",
  "Africa/Johannesburg": "ZAR",
  "Europe/London": "GBP",
  "Asia/Kolkata": "INR",
  "Asia/Calcutta": "INR",
  "Asia/Tokyo": "JPY",
  "America/Toronto": "CAD",
  "America/Vancouver": "CAD",
  "Australia/Sydney": "AUD",
  "Australia/Melbourne": "AUD",
  ...Object.fromEntries(EURO_ZONES.map((city) => [`Europe/${city}`, "EUR"])),
};

export function isCategory(value: string): boolean {
  return EVENT_CATEGORIES.some((category) => category.value === value);
}

export function isCurrency(value: string): boolean {
  return CURRENCIES.some((currency) => currency.code === value);
}

export function isRegistrationMode(value: string): boolean {
  return REGISTRATION_MODES.some((mode) => mode.value === value);
}

// Any IANA zone is valid, so a browser timezone that isn't in TIMEZONES still works.
export function isValidTimeZone(value: string): boolean {
  if (!value) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

export function currencyForTimeZone(timezone: string): string {
  return CURRENCY_BY_ZONE[timezone] ?? "USD";
}

// "GMT+01:00". Intl writes UTC itself as plain "GMT".
export function timeZoneOffset(timezone: string, date: Date): string {
  const offset = new Intl.DateTimeFormat("en-US", { timeZone: timezone, timeZoneName: "longOffset" })
    .formatToParts(date)
    .find((part) => part.type === "timeZoneName")?.value;
  return !offset || offset === "GMT" ? "GMT+00:00" : offset;
}

function offsetMinutes(offset: string): number {
  const [, sign, hours, minutes] = offset.match(/GMT([+-])(\d{2}):(\d{2})/) ?? [];
  if (!sign) return 0;
  return (sign === "-" ? -1 : 1) * (Number(hours) * 60 + Number(minutes));
}

// Sorted by current offset, labelled "(GMT+01:00) West Africa Time (Lagos)".
export function timeZoneOptions(selected: string, date: Date): { value: string; label: string }[] {
  const zones: { value: string; label: string }[] = [...TIMEZONES];
  if (isValidTimeZone(selected) && !zones.some((zone) => zone.value === selected)) {
    zones.push({ value: selected, label: selected.replaceAll("_", " ") });
  }
  return zones
    .map((zone) => ({ ...zone, offset: timeZoneOffset(zone.value, date) }))
    .sort((a, b) => offsetMinutes(a.offset) - offsetMinutes(b.offset) || a.label.localeCompare(b.label))
    .map(({ value, label, offset }) => ({ value, label: `(${offset}) ${label}` }));
}

// Up to 9 digits keeps the price exact once it becomes a number.
const PRICE_PATTERN = /^\d{1,9}(\.\d{1,2})?$/;

export function normalisePrice(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "0.00";
  return PRICE_PATTERN.test(trimmed) ? Number(trimmed).toFixed(2) : trimmed;
}

export function isValidPrice(value: string): boolean {
  return PRICE_PATTERN.test(value);
}

export function readEventSettingsForm(formData: FormData): EventSettingsInput {
  const field = (name: string) => String(formData.get(name) ?? "");
  const checked = (name: string) => formData.has(name);
  return {
    categories: [...new Set(formData.getAll("categories").map(String))],
    currency: field("currency"),
    defaultTicketPrice: normalisePrice(field("defaultTicketPrice")),
    timezone: field("timezone"),
    emailNotifications: checked("emailNotifications"),
    eventReminders: checked("eventReminders"),
    smsNotifications: SMS_AVAILABLE && checked("smsNotifications"),
    registration: field("registration"),
    qrCheckIn: checked("qrCheckIn"),
    trackSources: checked("trackSources"),
  };
}

export function validateEventSettings(input: EventSettingsInput): EventSettingsErrors {
  const errors: EventSettingsErrors = {};

  if (input.categories.length === 0 || !input.categories.every(isCategory)) {
    errors.categories = EVENT_SETTINGS_MESSAGES.categoriesMissing;
  }
  if (!isCurrency(input.currency)) errors.currency = EVENT_SETTINGS_MESSAGES.currencyInvalid;
  if (!isValidPrice(input.defaultTicketPrice)) errors.defaultTicketPrice = EVENT_SETTINGS_MESSAGES.priceInvalid;
  if (!isValidTimeZone(input.timezone)) errors.timezone = EVENT_SETTINGS_MESSAGES.timezoneInvalid;
  if (!isRegistrationMode(input.registration)) errors.registration = EVENT_SETTINGS_MESSAGES.registrationMissing;

  return errors;
}
