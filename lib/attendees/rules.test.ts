import { it } from "node:test";
import assert from "node:assert/strict";
import { filterAttendees, readAttendeeForm } from "./rules.ts";

const ada = { registration_id: "REG-1A2B3C4D", name: "Ada Lovelace", contact: "ada@example.com", source: "" };
const alan = { registration_id: "REG-9F8E7D6C", name: "Alan Turing", contact: "555-0100", source: "Email" };

it("filters attendees by partial or full name or registration ID", () => {
  const search = (query: string) => filterAttendees([ada, alan], query);
  assert.deepEqual(search(" "), [ada, alan]);
  assert.deepEqual(search("LOVE"), [ada]);
  assert.deepEqual(search(" alan turing "), [alan]);
  assert.deepEqual(search("9f8e"), [alan]);
  assert.deepEqual(search("REG-1A2B3C4D"), [ada]);
  assert.deepEqual(search("example.com"), []);
});

it("reads and trims submitted attendee fields", () => {
  const form = new FormData();
  form.set("name", "  Ada  ");
  assert.deepEqual(readAttendeeForm(form), { name: "Ada", contact: "", source: "" });
});
