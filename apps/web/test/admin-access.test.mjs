import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  getAdminIdentityFromDecodedToken,
  isAllowlistedAdminEmail,
  parseAdminEmailAllowlist,
} from "../lib/admin/access.js";

describe("admin access", () => {
  it("parses comma-separated allowlist emails", () => {
    assert.deepEqual(parseAdminEmailAllowlist(" Owner@Example.com, admin@example.com ,, "), [
      "owner@example.com",
      "admin@example.com",
    ]);
  });

  it("matches allowlisted emails case-insensitively", () => {
    assert.equal(isAllowlistedAdminEmail("OWNER@example.com", "owner@example.com"), true);
    assert.equal(isAllowlistedAdminEmail("other@example.com", "owner@example.com"), false);
  });

  it("allows Firebase users with an admin custom claim", () => {
    assert.deepEqual(
      getAdminIdentityFromDecodedToken(
        { uid: "uid-1", email: "anyone@example.com", admin: true },
        ""
      ),
      { uid: "uid-1", email: "anyone@example.com" }
    );
  });

  it("allows allowlisted emails without a custom claim", () => {
    assert.deepEqual(
      getAdminIdentityFromDecodedToken(
        { uid: "uid-2", email: "Owner@Example.com" },
        "owner@example.com"
      ),
      { uid: "uid-2", email: "Owner@Example.com" }
    );
  });

  it("rejects non-allowlisted users without admin claim", () => {
    assert.equal(
      getAdminIdentityFromDecodedToken(
        { uid: "uid-3", email: "student@example.com" },
        "owner@example.com"
      ),
      null
    );
  });
});
