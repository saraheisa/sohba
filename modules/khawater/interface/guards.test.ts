import { describe, expect, it } from "vitest";
import { isSameOrigin } from "@/lib/http";

const post = (headers: Record<string, string>) =>
  new Request("http://localhost:3000/api/khawater", { method: "POST", headers: { host: "localhost:3000", ...headers } });

describe("same-origin check for writes", () => {
  it("accepts a matching Origin and rejects another site", () => {
    expect(isSameOrigin(post({ origin: "http://localhost:3000" }))).toBe(true);
    expect(isSameOrigin(post({ origin: "https://evil.example" }))).toBe(false);
  });

  it("falls back to Sec-Fetch-Site when the browser leaves Origin off", () => {
    expect(isSameOrigin(post({ "sec-fetch-site": "same-origin" }))).toBe(true);
    expect(isSameOrigin(post({ "sec-fetch-site": "cross-site" }))).toBe(false);
    expect(isSameOrigin(post({}))).toBe(false);
  });
});
