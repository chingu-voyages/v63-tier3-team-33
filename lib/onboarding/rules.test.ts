import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  ABOUT_MAX_LENGTH,
  ORGANISATION_MESSAGES,
  ORGANISATION_NAME_MAX_LENGTH,
  SETUP_REQUIRED_PARAM,
  isValidWebsite,
  nextOnboardingPath,
  normaliseWebsite,
  pendingOnboardingStep,
  readOrganisationForm,
  setupRequiredPath,
  validateOrganisation,
  type OrganisationInput,
} from "./rules.ts";

const valid: OrganisationInput = {
  name: "Acme Events Group",
  type: "event_management",
  website: "",
  about: "",
};

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return data;
}

describe("validateOrganisation", () => {
  it("accepts the required fields alone (website and about are optional)", () => {
    assert.deepEqual(validateOrganisation(valid), {});
  });

  it("accepts a fully filled-in form", () => {
    const full = { ...valid, website: "https://www.acme.com", about: "We run tech meetups." };
    assert.deepEqual(validateOrganisation(full), {});
  });

  it("flags a missing name and type", () => {
    assert.deepEqual(validateOrganisation({ ...valid, name: "", type: "" }), {
      name: ORGANISATION_MESSAGES.nameMissing,
      type: ORGANISATION_MESSAGES.typeMissing,
    });
  });

  it("rejects a type that isn't one of the options", () => {
    assert.equal(validateOrganisation({ ...valid, type: "admin" }).type, ORGANISATION_MESSAGES.typeMissing);
  });

  it("rejects a name over the limit", () => {
    const name = "a".repeat(ORGANISATION_NAME_MAX_LENGTH + 1);
    assert.equal(validateOrganisation({ ...valid, name }).name, ORGANISATION_MESSAGES.nameTooLong);
  });

  it("allows exactly 500 characters of about text, but not 501", () => {
    assert.deepEqual(validateOrganisation({ ...valid, about: "a".repeat(ABOUT_MAX_LENGTH) }), {});
    assert.equal(
      validateOrganisation({ ...valid, about: "a".repeat(ABOUT_MAX_LENGTH + 1) }).about,
      ORGANISATION_MESSAGES.aboutTooLong,
    );
  });

  it("flags an invalid website only when one is given", () => {
    assert.equal(validateOrganisation({ ...valid, website: "https://acme" }).website, ORGANISATION_MESSAGES.websiteInvalid);
  });
});

describe("normaliseWebsite", () => {
  it("adds https:// when the scheme is missing", () => {
    assert.equal(normaliseWebsite("  www.acme.com "), "https://www.acme.com");
  });

  it("keeps an existing scheme and leaves blank input blank", () => {
    assert.equal(normaliseWebsite("http://acme.com"), "http://acme.com");
    assert.equal(normaliseWebsite("   "), "");
  });
});

describe("isValidWebsite", () => {
  it("accepts normal http(s) addresses", () => {
    assert.ok(isValidWebsite("https://www.acme.com"));
    assert.ok(isValidWebsite("http://acme.co.uk/about?x=1"));
  });

  it("rejects non-web schemes, hosts without a dot, and junk", () => {
    assert.ok(!isValidWebsite("javascript:alert(1)"));
    assert.ok(!isValidWebsite("ftp://acme.com"));
    assert.ok(!isValidWebsite("https://localhost"));
    assert.ok(!isValidWebsite("https://acme."));
    assert.ok(!isValidWebsite("https://not a site"));
  });
});

describe("readOrganisationForm", () => {
  it("trims text, normalises the website and fills in missing fields", () => {
    assert.deepEqual(readOrganisationForm(form({ name: "  Acme  ", type: "corporate", website: "acme.com" })), {
      name: "Acme",
      type: "corporate",
      website: "https://acme.com",
      about: "",
    });
  });
});

describe("nextOnboardingPath", () => {
  it("starts at Organisation Setup until it's saved, whatever the branding says", () => {
    assert.equal(nextOnboardingPath({ organisationSaved: false, brandingSaved: false, eventSettingsSaved: false }), "/onboarding/organisation");
    assert.equal(nextOnboardingPath({ organisationSaved: false, brandingSaved: true, eventSettingsSaved: true }), "/onboarding/organisation");
  });

  it("moves to Brand Customization once the organisation is saved", () => {
    assert.equal(nextOnboardingPath({ organisationSaved: true, brandingSaved: false, eventSettingsSaved: false }), "/onboarding/brand");
    assert.equal(nextOnboardingPath({ organisationSaved: true, brandingSaved: false, eventSettingsSaved: true }), "/onboarding/brand");
  });

  it("moves on to Event Settings once branding is saved too", () => {
    assert.equal(nextOnboardingPath({ organisationSaved: true, brandingSaved: true, eventSettingsSaved: false }), "/onboarding/event-settings");
  });

  it("sends a manager with saved event settings to the dashboard", () => {
    assert.equal(nextOnboardingPath({ organisationSaved: true, brandingSaved: true, eventSettingsSaved: true }), "/dashboard");
  });
});

describe("pendingOnboardingStep", () => {
  it("names the first unfinished step, so event creation can send the organizer there", () => {
    assert.equal(pendingOnboardingStep({ organisationSaved: false, brandingSaved: false, eventSettingsSaved: false })?.key, "organisation");
    assert.equal(pendingOnboardingStep({ organisationSaved: true, brandingSaved: false, eventSettingsSaved: false })?.key, "brand");
    assert.equal(pendingOnboardingStep({ organisationSaved: true, brandingSaved: true, eventSettingsSaved: false })?.key, "event-settings");
  });

  it("is undefined once onboarding is finished", () => {
    assert.equal(pendingOnboardingStep({ organisationSaved: true, brandingSaved: true, eventSettingsSaved: true }), undefined);
  });
});

describe("setupRequiredPath", () => {
  it("marks the step so it can explain why the organizer is there", () => {
    assert.equal(setupRequiredPath("/onboarding/brand"), `/onboarding/brand?${SETUP_REQUIRED_PARAM}=event`);
  });
});
