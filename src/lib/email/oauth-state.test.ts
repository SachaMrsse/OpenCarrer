import { expect, test, vi } from "vitest";
vi.mock("server-only", () => ({}));
process.env.BETTER_AUTH_SECRET ||= "x".repeat(32);
import { checkOAuthState, makeOAuthState } from "@/lib/email/oauth-state";
test("state", () => {
  const a = makeOAuthState("u1", "google"),
    b = makeOAuthState("u1", "google");
  expect(checkOAuthState(a, "u1", "google")).toBe(true);
  expect(checkOAuthState(b, "u1", "google")).toBe(true);
  expect(checkOAuthState(a, "u2", "google")).toBe(false);
  expect(checkOAuthState(a + "x", "u1", "google")).toBe(false);
  expect(checkOAuthState(null, "u1", "google")).toBe(false);
});
