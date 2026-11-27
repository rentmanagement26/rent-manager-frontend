// Checks how plan-limit usage is worked out, and how the API's refusals are turned into sentences.
import { describe, expect, it, vi } from "vitest";
import { describeApiRefusal } from "@/lib/api-error";
import { PROPERTIES_LIMIT, getLimitUsage } from "@/lib/plan-limits";

vi.mock("@/lib/billing-api", () => ({
  getMySubscription: vi.fn(async () => ({ limits: [{ key: "properties.max", displayName: "Properties", limit: 1, used: 1 }, { key: "units.max", displayName: "Units", limit: 5, used: 2 }] })),
}));

describe("getLimitUsage", () => {
  it("says full when used reaches the limit", async () => {
    expect(await getLimitUsage("token", PROPERTIES_LIMIT)).toEqual({ used: 1, limit: 1, full: true });
  });

  it("says not full below the limit", async () => {
    expect(await getLimitUsage("token", "units.max")).toEqual({ used: 2, limit: 5, full: false });
  });

  it("gives null for an unknown limit", async () => {
    expect(await getLimitUsage("token", "nothing.max")).toBeNull();
  });
});

describe("describeApiRefusal", () => {
  it("uses the backend's message for limit_reached", async () => {
    const response = new Response(JSON.stringify({ code: "limit_reached", message: "Your Basic plan allows 1 property.", limit: 1 }), { status: 403 });
    expect(await describeApiRefusal(response, "property", "properties")).toEqual({ message: "Your Basic plan allows 1 property.", limitReached: true });
  });

  it("falls back to its own sentence when the message is missing", async () => {
    const response = new Response(JSON.stringify({ code: "limit_reached", limit: 1 }), { status: 403 });
    const result = await describeApiRefusal(response, "property", "properties");
    expect(result.limitReached).toBe(true);
    expect(result.message).toContain("1 property");
  });

  it("says the property was not found on a 404", async () => {
    const response = new Response(JSON.stringify({ error: "not_found" }), { status: 404 });
    expect(await describeApiRefusal(response, "unit", "units", "property")).toEqual({ message: "We could not find that property.", limitReached: false });
  });
});
