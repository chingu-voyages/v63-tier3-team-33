import { it } from "node:test";
import assert from "node:assert/strict";
import { filterAttendees, readAttendeeForm, sourceLabel, turnoutBySource } from "./rules.ts";

const ada = { registration_id: "REG-1A2B3C4D", name: "Ada Lovelace", contact: "ada@example.com", source: "", checked_in_at: null };
const alan = { registration_id: "REG-9F8E7D6C", name: "Alan Turing", contact: "555-0100", source: "Email", checked_in_at: null };

it("filters attendees by partial or full name or registration ID", () => {
  const search = (query: string) => filterAttendees([ada, alan], query);
  assert.deepEqual(search(" "), [ada, alan]);
  assert.deepEqual(search("LOVE"), [ada]);
  assert.deepEqual(search(" alan turing "), [alan]);
  assert.deepEqual(search("9f8e"), [alan]);
  assert.deepEqual(search("REG-1A2B3C4D"), [ada]);
  assert.deepEqual(search("example.com"), []);
});

it("reads and trims submitted attendee fields, recording a blank source as Unknown", () => {
  const form = new FormData();
  form.set("name", "  Ada  ");
  assert.deepEqual(readAttendeeForm(form), { name: "Ada", contact: "", source: "Unknown" });
});

it("accepts only listed sources, using their standard labels", () => {
  const read = (source: string) => {
    const form = new FormData();
    form.set("source", source);
    return readAttendeeForm(form).source;
  };
  assert.equal(read(" social media "), "Social Media");
  assert.equal(read("Referral"), "Referral");
  assert.equal(read("  "), "Unknown");
  assert.equal(read("Flyer"), null);
  assert.equal(read("Unknown"), null);
});

it("labels stored sources consistently, folding unlisted text into Other", () => {
  assert.equal(sourceLabel("Email"), "Email");
  assert.equal(sourceLabel(" email "), "Email");
  for (const blank of ["", " ", "unknown", "Unknown"]) assert.equal(sourceLabel(blank), "Unknown");
  assert.equal(sourceLabel("Flyer"), "Other");
});

it("counts registrations and check-ins for every source, including Unknown", () => {
  const at = "2026-12-19T12:00:00Z";
  const attendees = [["Email", at], [" email ", null], ["", at], ["unknown", null], [" ", null], ["Flyer", null],
    ["Social Media", at], ["social media", null], ["Other", null]]
    .map(([source, checked_in_at]) => ({ source: source ?? "", checked_in_at }));
  assert.deepEqual(turnoutBySource(attendees), [
    { name: "Unknown", registrations: 3, checkIns: 1 },
    { name: "Email", registrations: 2, checkIns: 1 },
    { name: "Other", registrations: 2, checkIns: 0 },
    { name: "Social Media", registrations: 2, checkIns: 1 },
  ]);
  attendees[5] = { source: "Email", checked_in_at: at };
  attendees[8] = { source: "Email", checked_in_at: null };
  assert.deepEqual(turnoutBySource(attendees)[0], { name: "Email", registrations: 4, checkIns: 2 });
  assert.deepEqual(turnoutBySource([]), []);
});
