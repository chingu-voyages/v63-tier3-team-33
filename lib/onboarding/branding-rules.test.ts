import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  BRANDING_MESSAGES,
  BRAND_NAME_MAX_LENGTH,
  LOGO_MAX_BYTES,
  normaliseHex,
  readBrandingForm,
  readLogoUpload,
  readableTextColor,
  validateBranding,
  validateLogo,
  type BrandingInput,
} from "./branding-rules.ts";

const valid: BrandingInput = {
  brandName: "Amazing Grace Events",
  primaryColor: "#7C3AED",
  secondaryColor: "#A78BFA",
  font: "inter",
};
const noLogo = { remove: false };

function form(fields: Record<string, string | File>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return data;
}

function file(type: string, size: number): File {
  return new File([new Uint8Array(size)], "logo", { type });
}

describe("validateBranding", () => {
  it("accepts valid branding without a logo", () => {
    assert.deepEqual(validateBranding(valid, noLogo), {});
  });

  it("flags an empty or too-long brand name", () => {
    assert.equal(validateBranding({ ...valid, brandName: "" }, noLogo).brandName, BRANDING_MESSAGES.brandNameMissing);
    assert.equal(
      validateBranding({ ...valid, brandName: "a".repeat(BRAND_NAME_MAX_LENGTH + 1) }, noLogo).brandName,
      BRANDING_MESSAGES.brandNameTooLong,
    );
  });

  it("flags invalid colours and an unknown font", () => {
    assert.deepEqual(validateBranding({ ...valid, primaryColor: "blue", secondaryColor: "#12", font: "comic_sans" }, noLogo), {
      primaryColor: BRANDING_MESSAGES.colorInvalid,
      secondaryColor: BRANDING_MESSAGES.colorInvalid,
      font: BRANDING_MESSAGES.fontMissing,
    });
  });

  it("checks an uploaded logo", () => {
    assert.equal(validateBranding(valid, { file: file("image/gif", 10), remove: false }).logo, BRANDING_MESSAGES.logoType);
  });
});

describe("validateLogo", () => {
  it("accepts PNG, JPG and SVG up to 2MB", () => {
    for (const type of ["image/png", "image/jpeg", "image/svg+xml"]) {
      assert.equal(validateLogo({ type, size: LOGO_MAX_BYTES }), undefined);
    }
  });

  it("rejects other formats and files over 2MB", () => {
    assert.equal(validateLogo({ type: "image/gif", size: 100 }), BRANDING_MESSAGES.logoType);
    assert.equal(validateLogo({ type: "image/png", size: LOGO_MAX_BYTES + 1 }), BRANDING_MESSAGES.logoSize);
  });
});

describe("normaliseHex", () => {
  it("adds the # and uppercases", () => {
    assert.equal(normaliseHex(" 7c3aed "), "#7C3AED");
  });

  it("expands the short form", () => {
    assert.equal(normaliseHex("#abc"), "#AABBCC");
  });

  it("returns anything else as typed", () => {
    assert.equal(normaliseHex("blue"), "blue");
  });
});

describe("readableTextColor", () => {
  it("uses white on dark colours and black on light ones", () => {
    assert.equal(readableTextColor("#7C3AED"), "#FFFFFF");
    assert.equal(readableTextColor("#FDE047"), "#000000");
  });
});

describe("reading the form", () => {
  it("trims the name and normalises colours", () => {
    assert.deepEqual(
      readBrandingForm(form({ brandName: "  Acme ", primaryColor: "7c3aed", secondaryColor: "#abc", font: "lato" })),
      { brandName: "Acme", primaryColor: "#7C3AED", secondaryColor: "#AABBCC", font: "lato" },
    );
  });

  it("treats the empty file a browser sends as no logo", () => {
    assert.deepEqual(readLogoUpload(form({ logo: file("application/octet-stream", 0) })), { file: undefined, remove: false });
  });

  it("reads a chosen logo and the remove flag", () => {
    const logo = file("image/png", 10);
    const upload = readLogoUpload(form({ logo, removeLogo: "1" }));
    assert.equal(upload.file?.size, 10);
    assert.equal(upload.remove, true);
  });
});
