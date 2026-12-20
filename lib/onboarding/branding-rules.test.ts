import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  BRANDING_MESSAGES,
  BRAND_NAME_MAX_LENGTH,
  LOGO_MAX_BYTES,
  isSafeSvg,
  logoBytesMatchType,
  logoContentMatches,
  logoStoragePath,
  normaliseHex,
  planLogoChange,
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

const PNG_BYTES = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
const JPEG_BYTES = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
const SVG_BYTES = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><circle r="5" fill="#7C3AED"/></svg>');

describe("logo content", () => {
  it("accepts each type when the bytes match it", () => {
    assert.equal(logoBytesMatchType(PNG_BYTES, "image/png"), true);
    assert.equal(logoBytesMatchType(JPEG_BYTES, "image/jpeg"), true);
    assert.equal(logoBytesMatchType(SVG_BYTES, "image/svg+xml"), true);
  });

  it("rejects bytes that don't match the claimed type, and unknown types", () => {
    assert.equal(logoBytesMatchType(PNG_BYTES, "image/jpeg"), false);
    assert.equal(logoBytesMatchType(JPEG_BYTES, "image/png"), false);
    assert.equal(logoBytesMatchType(new Uint8Array([]), "image/png"), false);
    assert.equal(logoBytesMatchType(PNG_BYTES, "image/gif"), false);
  });

  it("refuses an SVG that could run script", () => {
    for (const svg of [
      "<svg><script>alert(1)</script></svg>",
      '<svg onload="alert(1)"></svg>',
      '<svg><a href="javascript:alert(1)"><text>x</text></a></svg>',
      "<svg><foreignObject><div>x</div></foreignObject></svg>",
      '<!DOCTYPE svg [<!ENTITY x SYSTEM "file:///etc/passwd">]><svg></svg>',
    ]) {
      assert.equal(isSafeSvg(svg), false, svg);
    }
  });

  it("needs an <svg> element", () => {
    assert.equal(isSafeSvg("just some text"), false);
    assert.equal(isSafeSvg(new TextDecoder().decode(SVG_BYTES)), true);
  });

  it("keeps a logo that embeds a raster image", () => {
    const embedded = '<svg xmlns:xlink="http://www.w3.org/1999/xlink"><image xlink:href="data:image/png;base64,iVBORw0KGgo="/></svg>';
    assert.equal(isSafeSvg(embedded), true);
  });

  it("checks the bytes of an uploaded file, not its name or claimed type", async () => {
    assert.equal(await logoContentMatches(new File([PNG_BYTES], "logo.png", { type: "image/png" })), true);
    assert.equal(await logoContentMatches(new File([SVG_BYTES], "logo.svg", { type: "image/png" })), false);
  });
});

describe("logoStoragePath", () => {
  it("puts the logo in the owner's folder with the right extension", () => {
    assert.equal(logoStoragePath("owner-1", "image/png", "abc"), "owner-1/abc.png");
    assert.equal(logoStoragePath("owner-1", "image/jpeg", "abc"), "owner-1/abc.jpg");
    assert.equal(logoStoragePath("owner-1", "image/svg+xml", "abc"), "owner-1/abc.svg");
  });

  it("returns null for a type that isn't accepted", () => {
    assert.equal(logoStoragePath("owner-1", "image/gif", "abc"), null);
  });
});

describe("planLogoChange", () => {
  const newPath = "owner-1/new.png";
  const newFile = { file: new File([new Uint8Array(10)], "logo.png", { type: "image/png" }), remove: false };

  it("keeps the current logo when nothing changed", () => {
    assert.deepEqual(planLogoChange("owner-1/old.png", { remove: false }, null), {
      nextPath: "owner-1/old.png",
      uploadPath: null,
      removePath: null,
    });
  });

  it("uploads a replacement and removes the logo it replaces", () => {
    assert.deepEqual(planLogoChange("owner-1/old.png", newFile, newPath), {
      nextPath: newPath,
      uploadPath: newPath,
      removePath: "owner-1/old.png",
    });
  });

  it("uploads a first logo without removing anything", () => {
    assert.deepEqual(planLogoChange(null, newFile, newPath), { nextPath: newPath, uploadPath: newPath, removePath: null });
  });

  it("removes the logo when asked to", () => {
    assert.deepEqual(planLogoChange("owner-1/old.png", { remove: true }, null), {
      nextPath: null,
      uploadPath: null,
      removePath: "owner-1/old.png",
    });
  });

  it("has nothing to remove when there was no logo", () => {
    assert.deepEqual(planLogoChange(null, { remove: true }, null), { nextPath: null, uploadPath: null, removePath: null });
  });
});
