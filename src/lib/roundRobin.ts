// Round-robin hand-out of new leads, as pure functions (no database), so the
// rules can be tested. The database side is in roundRobinPick.ts.

/** The next person in turn: the first id after the cursor, wrapping to the start. Ids are compared in sorted order. */
export function nextInTurn(ids: readonly string[], cursor: string | null): string | null {
  if (ids.length === 0) return null;
  const sorted = [...ids].sort();
  return sorted.find((id) => cursor === null || id > cursor) ?? sorted[0];
}

const toMinutes = (hhmm: string | null | undefined): number | null => {
  const m = /^(\d{2}):(\d{2})$/.exec(hhmm ?? "");
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  return h < 24 && min < 60 ? h * 60 + min : null;
};

/**
 * Is a person who has not checked in "absent" right now? Only on a working day,
 * and only after the shift start plus grace and before the shift end. Before the
 * shift nobody has had the chance to check in yet, so nobody is skipped for it.
 */
export function absenceCounts(input: {
  workingDay: boolean;
  minutesNow: number;
  shiftStart: string | null;
  shiftEnd: string | null;
  graceMinutes: number;
}): boolean {
  const start = toMinutes(input.shiftStart);
  const end = toMinutes(input.shiftEnd);
  if (!input.workingDay || start === null || end === null) return false;
  return input.minutesNow >= start + input.graceMinutes && input.minutesNow < end;
}

/**
 * Who can be given a lead. People on approved leave are skipped; during the
 * shift, so are people who have not checked in (or have checked out). If that
 * would leave nobody, the rules relax step by step rather than leave the lead
 * unassigned: first ignore check-in, then ignore leave.
 */
export function availablePeople(input: {
  eligible: readonly string[];
  onLeave: ReadonlySet<string>;
  checkedIn: ReadonlySet<string>;
  absenceCounts: boolean;
}): string[] {
  const free = input.eligible.filter((id) => !input.onLeave.has(id));
  const present = input.absenceCounts ? free.filter((id) => input.checkedIn.has(id)) : free;
  if (present.length > 0) return present;
  if (free.length > 0) return free;
  return [...input.eligible];
}
