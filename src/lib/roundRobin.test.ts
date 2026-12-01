import { describe, expect, it } from "vitest";
import { absenceCounts, availablePeople, nextInTurn } from "./roundRobin";

describe("nextInTurn", () => {
  it("goes round in id order and wraps", () => {
    const ids = ["c", "a", "b"];
    expect(nextInTurn(ids, null)).toBe("a");
    expect(nextInTurn(ids, "a")).toBe("b");
    expect(nextInTurn(ids, "c")).toBe("a");
  });
  it("copes with a cursor that is no longer in the list", () => {
    expect(nextInTurn(["a", "d"], "b")).toBe("d");
    expect(nextInTurn([], "a")).toBeNull();
  });
});

describe("absenceCounts", () => {
  const shift = { shiftStart: "10:00", shiftEnd: "19:00", graceMinutes: 15 };
  it("only during the shift of a working day, after grace", () => {
    expect(absenceCounts({ ...shift, workingDay: true, minutesNow: 10 * 60 + 10 })).toBe(false);
    expect(absenceCounts({ ...shift, workingDay: true, minutesNow: 10 * 60 + 15 })).toBe(true);
    expect(absenceCounts({ ...shift, workingDay: true, minutesNow: 19 * 60 })).toBe(false);
    expect(absenceCounts({ ...shift, workingDay: false, minutesNow: 12 * 60 })).toBe(false);
    expect(absenceCounts({ shiftStart: null, shiftEnd: null, graceMinutes: 15, workingDay: true, minutesNow: 12 * 60 })).toBe(false);
  });
});

describe("availablePeople", () => {
  const eligible = ["a", "b", "c"];
  it("skips people on leave, and absentees during the shift", () => {
    expect(availablePeople({ eligible, onLeave: new Set(["a"]), checkedIn: new Set(["b"]), absenceCounts: true })).toEqual(["b"]);
    expect(availablePeople({ eligible, onLeave: new Set(["a"]), checkedIn: new Set(), absenceCounts: false })).toEqual(["b", "c"]);
  });
  it("relaxes instead of leaving a lead unassigned", () => {
    expect(availablePeople({ eligible, onLeave: new Set(), checkedIn: new Set(), absenceCounts: true })).toEqual(eligible);
    expect(availablePeople({ eligible, onLeave: new Set(eligible), checkedIn: new Set(), absenceCounts: true })).toEqual(eligible);
  });
});
