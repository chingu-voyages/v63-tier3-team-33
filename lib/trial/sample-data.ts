// Sample workspace for the guest trial (SCRUM-33). Every name here is made up.
// Rows match the database columns. Dates are relative to `now`, so the past
// events always have results and the upcoming ones can always be promoted.
// Add sample attendees and check-ins here when those features exist.

import { DEFAULT_BRANDING } from "../onboarding/branding-rules.ts";
import type { AnalysisReport } from "../analysis/gemini.ts";
import type { AnalysisMetrics } from "../analysis/rules.ts";

export type TrialSeed = ReturnType<typeof buildTrialSeed>;

type SampleCity = { name: string; latitude: number; longitude: number };

// Real cities with GeoNames coordinates, so the sample events work with city search.
const LAGOS: SampleCity = { name: "Lagos, Nigeria", latitude: 6.45407, longitude: 3.39467 };
const ACCRA: SampleCity = { name: "Accra, Greater Accra Region, Ghana", latitude: 5.55602, longitude: -0.1969 };

type SampleEvent = {
  name: string;
  daysFromNow: number;
  location: string;
  city: SampleCity;
  category: string;
  description: string;
  expected: number;
  results?: { registrations: number; attendance: number };
  analysis?: { metrics: AnalysisMetrics; report: AnalysisReport };
};

const START_TIME = "18:00";
const END_TIME = "21:00";

const SAMPLE_EVENTS: SampleEvent[] = [
  {
    name: "Spring Product Meetup",
    daysFromNow: -60,
    location: "Riverside Hall",
    city: LAGOS,
    category: "networking",
    description: "An evening of product demos, short talks and networking for local makers and early customers.",
    expected: 150,
    results: { registrations: 160, attendance: 132 },
    analysis: {
      metrics: {
        expectedAttendance: 150, capacity: 180, ticketsSold: 160, attendance: 132, engagedAttendees: 95,
        revenue: 3200, currency: "USD",
        ageUnder18: 0, age18to24: 22, age25to34: 54, age35to44: 34, age45to54: 15, age55plus: 7,
      },
      report: {
        summary: "132 people attended against an expectation of 150, filling 73% of the 180-person capacity. Revenue was $3,200 from 160 tickets.",
        strengths: "Ticket sales passed the expectation (160 sold vs 150 expected), and 95 of 132 attendees (72%) took part in the demos or Q&A.",
        improvements: "28 ticket holders (18%) didn't attend, and 48 places stayed empty.",
        attendance: "Turnout was 83% of tickets sold and 88% of the expected 150.",
        demographics: "25 to 34 year olds were the largest group (54 people, 41%), followed by 35 to 44 (34 people, 26%). Under 25s made up 17%.",
        revenue: "$3,200 from 160 tickets is $20 per ticket, or about $24 per person who attended.",
        engagement: "72% engagement (95 of 132) is strong for a mixed talk and networking format.",
        recommendations: {
          attendance: [
            "Send a reminder the day before: 132 of 160 ticket holders came.",
            "Release unsold places as a last-minute offer, since 160 tickets sold against a capacity of 180.",
          ],
          revenue: [
            "Add an early-bird tier to build on the $3,200 from 160 tickets.",
            "Offer a paid add-on for the demo sessions, which 95 attendees joined.",
          ],
          targeting: [
            "Aim promotion at 25 to 34 year olds, the largest group with 54 attendees.",
            "Partner with professional networks to reach more of the 34 attendees aged 35 to 44.",
          ],
        },
      },
    },
  },
  {
    name: "Community Coding Workshop",
    daysFromNow: -30,
    location: "Elm Street Library",
    city: LAGOS,
    category: "workshop",
    description: "A hands-on beginner workshop where attendees build their first web page with volunteer mentors.",
    expected: 60,
    results: { registrations: 58, attendance: 41 },
    analysis: {
      metrics: {
        expectedAttendance: 60, capacity: 60, ticketsSold: 58, attendance: 41, engagedAttendees: 36,
        revenue: 870, currency: "USD",
        ageUnder18: 3, age18to24: 14, age25to34: 13, age35to44: 7, age45to54: 3, age55plus: 1,
      },
      report: {
        summary: "41 of 58 ticket holders attended (71%), below the 60 expected. Revenue was $870.",
        strengths: "Engagement was very high: 36 of 41 attendees (88%) completed the exercises with a mentor.",
        improvements: "17 ticket holders (29%) didn't come, which left mentors with spare capacity.",
        attendance: "Attendance reached 68% of the 60-person capacity.",
        demographics: "Most attendees were 18 to 34 (27 people, 66%). Only 4 were over 45.",
        revenue: "$870 from 58 tickets is $15 per ticket.",
        engagement: "88% engagement suggests the format works; the limit was turnout, not interest.",
        recommendations: {
          attendance: [
            "Ask for a small refundable deposit: only 41 of 58 ticket holders came.",
            "Keep a waiting list to fill late cancellations, since 58 tickets were sold for 60 places.",
          ],
          revenue: [
            "Add an optional supporter ticket to build on the $870 raised.",
            "Offer a paid follow-up session to the 36 attendees who completed the exercises.",
          ],
          targeting: [
            "Promote through universities, since 14 attendees were 18 to 24.",
            "Reach coding groups for 25 to 34 year olds, who made up 13 attendees.",
          ],
        },
      },
    },
  },
  {
    name: "Summer Networking Night",
    daysFromNow: -10,
    location: "Harbour View Rooftop",
    city: ACCRA,
    category: "networking",
    description: "A relaxed evening for local professionals to meet, with short introductions from three community groups.",
    expected: 200,
    results: { registrations: 210, attendance: 168 },
  },
  {
    name: "Autumn Design Conference",
    daysFromNow: 21,
    location: "Northgate Conference Centre",
    city: LAGOS,
    category: "conference",
    description: "A one-day conference on product and service design, with talks, portfolio reviews and a closing panel.",
    expected: 300,
  },
  {
    name: "Volunteer Thank-You Evening",
    daysFromNow: 45,
    location: "Oak Park Community Centre",
    city: ACCRA,
    category: "other",
    description: "A dinner and awards evening to thank this year's volunteers.",
    expected: 80,
  },
];

function isoDate(now: Date, days: number): string {
  return new Date(now.getTime() + days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export function buildTrialSeed(ownerId: string, now: Date, newId: () => string = () => crypto.randomUUID()) {
  const events = SAMPLE_EVENTS.map((sample) => ({ id: newId(), date: isoDate(now, sample.daysFromNow), sample }));
  return {
    organisation: {
      owner_id: ownerId,
      name: "Brightside Events (sample)",
      type: "event_management",
      about: "A made-up events team for trying out EventPlanner.",
      brand_name: "Brightside",
      primary_color: DEFAULT_BRANDING.primaryColor,
      secondary_color: DEFAULT_BRANDING.secondaryColor,
      font: DEFAULT_BRANDING.font,
      branding_saved_at: now.toISOString(),
      event_settings_completed_at: now.toISOString(),
    },
    events: events.map(({ id, date, sample }) => ({
      id, owner_id: ownerId, name: sample.name, event_date: date, event_time: START_TIME,
      location: sample.location, category: sample.category, description: sample.description, expected_attendance: sample.expected,
      place_name: sample.city.name, latitude: sample.city.latitude, longitude: sample.city.longitude,
    })),
    comparisons: events.flatMap(({ id, date, sample }) => sample.results ? [{
      event_id: id, ended_at: `${date}T${END_TIME}:00Z`, start_offset: "+00:00",
      registrations: sample.results.registrations, attendance: sample.results.attendance,
    }] : []),
    reports: events.flatMap(({ id, date, sample }) => sample.analysis ? [{
      event_id: id, metrics: sample.analysis.metrics, report: sample.analysis.report,
      generated_at: `${isoDate(new Date(`${date}T12:00:00Z`), 1)}T09:00:00.000Z`,
    }] : []),
  };
}
