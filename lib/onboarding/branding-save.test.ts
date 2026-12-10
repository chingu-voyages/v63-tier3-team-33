import { describe, it } from "node:test";
import assert from "node:assert/strict";
import type { BrandingInput, LogoUpload } from "./branding-rules.ts";
import { runBrandingSave, type BrandingStore, type CurrentOrganisation } from "./branding-save.ts";

const OWNER = "11111111-1111-1111-1111-111111111111";
const FILE_ID = "new-file";
const OLD_PATH = `${OWNER}/old-file.png`;
const NEW_PATH = `${OWNER}/${FILE_ID}.png`;

const branding: BrandingInput = {
  brandName: "Acme Events",
  primaryColor: "#7C3AED",
  secondaryColor: "#A78BFA",
  font: "inter",
};

const noLogo: LogoUpload = { remove: false };
const pngUpload: LogoUpload = { file: new File([new Uint8Array(10)], "logo.png", { type: "image/png" }), remove: false };

type StoreOptions = {
  organisation?: CurrentOrganisation | null;
  readFails?: boolean;
  uploadFails?: boolean;
  updateSaves?: boolean;
};

// Records each call in order, so a test can check what ran and when.
function fakeStore({
  organisation = { organisationId: "org-1", logoPath: null },
  readFails = false,
  uploadFails = false,
  updateSaves = true,
}: StoreOptions = {}) {
  const calls: string[] = [];
  const uploads: string[] = [];
  const updates: Parameters<BrandingStore["updateBranding"]>[0][] = [];
  const deletes: string[][] = [];
  const store: BrandingStore = {
    async findOrganisation() {
      calls.push("find");
      return readFails ? { ok: false } : { ok: true, organisation };
    },
    async uploadLogo(path) {
      calls.push("upload");
      uploads.push(path);
      return !uploadFails;
    },
    async updateBranding(update) {
      calls.push("update");
      updates.push(update);
      return updateSaves;
    },
    async deleteLogos(paths) {
      calls.push("delete");
      deletes.push(paths);
    },
  };
  return { store, calls, uploads, updates, deletes };
}

function save(store: BrandingStore, logo: LogoUpload = noLogo) {
  return runBrandingSave(store, { ownerId: OWNER, branding, logo, fileId: FILE_ID });
}

describe("runBrandingSave: finding the organisation", () => {
  it("stops without writing when the organisation can't be read", async () => {
    const { store, calls } = fakeStore({ readFails: true });
    assert.deepEqual(await save(store), { ok: false, reason: "failed" });
    assert.deepEqual(calls, ["find"]);
  });

  it("asks for Step 1 when there's no organisation, and writes nothing", async () => {
    const { store, calls } = fakeStore({ organisation: null });
    assert.deepEqual(await save(store, pngUpload), { ok: false, reason: "no-organisation" });
    assert.deepEqual(calls, ["find"]);
  });
});

describe("runBrandingSave: logo checks", () => {
  it("refuses a logo type it doesn't accept, before touching storage", async () => {
    const gif: LogoUpload = { file: new File([new Uint8Array(10)], "logo.gif", { type: "image/gif" }), remove: false };
    const { store, calls } = fakeStore();
    assert.deepEqual(await save(store, gif), { ok: false, reason: "invalid-logo" });
    assert.deepEqual(calls, ["find"]);
  });
});

describe("runBrandingSave: successful saves", () => {
  it("saves the branding and leaves an untouched logo alone", async () => {
    const { store, calls, updates, deletes } = fakeStore({ organisation: { organisationId: "org-1", logoPath: OLD_PATH } });
    assert.deepEqual(await save(store), { ok: true });
    assert.deepEqual(calls, ["find", "update"]);
    assert.deepEqual(updates, [{ organisationId: "org-1", expectedLogoPath: OLD_PATH, branding, logoPath: OLD_PATH }]);
    assert.deepEqual(deletes, []);
  });

  it("uploads a first logo, then saves its path", async () => {
    const { store, calls, uploads, updates, deletes } = fakeStore();
    assert.deepEqual(await save(store, pngUpload), { ok: true });
    assert.deepEqual(calls, ["find", "upload", "update"]);
    assert.deepEqual(uploads, [NEW_PATH]);
    assert.equal(updates[0].logoPath, NEW_PATH);
    assert.equal(updates[0].expectedLogoPath, null);
    assert.deepEqual(deletes, []);
  });

  it("replaces a logo: uploads the new one, saves, then deletes the old one", async () => {
    const { store, calls, updates, deletes } = fakeStore({ organisation: { organisationId: "org-1", logoPath: OLD_PATH } });
    assert.deepEqual(await save(store, pngUpload), { ok: true });
    assert.deepEqual(calls, ["find", "upload", "update", "delete"]);
    assert.equal(updates[0].logoPath, NEW_PATH);
    assert.equal(updates[0].expectedLogoPath, OLD_PATH);
    assert.deepEqual(deletes, [[OLD_PATH]]);
  });

  it("removes the logo: saves without it, then deletes the file", async () => {
    const { store, calls, updates, deletes } = fakeStore({ organisation: { organisationId: "org-1", logoPath: OLD_PATH } });
    assert.deepEqual(await save(store, { remove: true }), { ok: true });
    assert.deepEqual(calls, ["find", "update", "delete"]);
    assert.equal(updates[0].logoPath, null);
    assert.deepEqual(deletes, [[OLD_PATH]]);
  });
});

describe("runBrandingSave: failures", () => {
  it("doesn't save the row when the upload fails, and keeps the old logo", async () => {
    const { store, calls, deletes } = fakeStore({
      organisation: { organisationId: "org-1", logoPath: OLD_PATH },
      uploadFails: true,
    });
    assert.deepEqual(await save(store, pngUpload), { ok: false, reason: "failed" });
    assert.deepEqual(calls, ["find", "upload"]);
    assert.deepEqual(deletes, []);
  });

  it("removes its own upload when the save fails, and never the old logo", async () => {
    const { store, calls, uploads, deletes } = fakeStore({
      organisation: { organisationId: "org-1", logoPath: OLD_PATH },
      updateSaves: false,
    });
    assert.deepEqual(await save(store, pngUpload), { ok: false, reason: "failed" });
    assert.deepEqual(calls, ["find", "upload", "update", "delete"]);
    assert.deepEqual(uploads, [NEW_PATH]);
    assert.deepEqual(deletes, [[NEW_PATH]]);
  });

  it("reports a failed save with no logo change without touching storage", async () => {
    const { store, calls, deletes } = fakeStore({ updateSaves: false });
    assert.deepEqual(await save(store), { ok: false, reason: "failed" });
    assert.deepEqual(calls, ["find", "update"]);
    assert.deepEqual(deletes, []);
  });
});
