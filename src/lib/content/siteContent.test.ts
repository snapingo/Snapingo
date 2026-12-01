import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ db: {} }));

import { monthYear } from "./siteContent";

describe("monthYear", () => {
  it("shows a trip date as month and year, whatever the server's time zone", () => {
    expect(monthYear(new Date("2025-12-05T00:00:00Z"))).toBe("Dec 2025");
    expect(monthYear(new Date("2026-01-01T00:00:00Z"))).toBe("Jan 2026");
  });
  it("shows nothing when there is no date", () => {
    expect(monthYear(null)).toBeNull();
  });
});
