import assert from "node:assert/strict";
import test from "node:test";

import { cmsApiHeaders, getCmsApiOrigin } from "./cms-api.js";

test("getCmsApiOrigin defaults to https://y99.vn", () => {
  const previous = process.env.CMS_API_ORIGIN;
  delete process.env.CMS_API_ORIGIN;
  assert.equal(getCmsApiOrigin(), "https://y99.vn");
  if (previous === undefined) {
    delete process.env.CMS_API_ORIGIN;
  } else {
    process.env.CMS_API_ORIGIN = previous;
  }
});

test("cmsApiHeaders sends the allowed CMS origin and keeps caller headers", () => {
  const headers = cmsApiHeaders({ Accept: "application/json" });
  assert.equal(headers.get("Origin"), getCmsApiOrigin());
  assert.equal(headers.get("Referer"), `${getCmsApiOrigin()}/`);
  assert.equal(headers.get("Accept"), "application/json");
});
