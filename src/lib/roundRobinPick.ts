import { db } from "@/lib/db";
import { absenceCounts, availablePeople, nextInTurn } from "@/lib/roundRobin";

// Reads the CRM's tables ("AttendanceSetting", "Attendance", "LeaveRequest",
// "Holiday") with raw SQL, because this project's Prisma schema does not know
// them. Anything unexpected (a missing table, a failed query) gives `undefined`,
// and the caller falls back to the original least-loaded hand-out, so a CRM
// problem can never stop a lead from being saved or assigned.

const LEAD_ELIGIBLE_JOB_ROLES = ["TRAVEL_EXECUTIVE", "BDE"] as const;
const IST_OFFSET_MS = 330 * 60_000;

type SettingsRow = {
  roundRobinEnabled: boolean;
  roundRobinSkipAbsent: boolean;
  roundRobinCursor: string | null;
  shiftStart: string | null;
  shiftEnd: string | null;
  graceMinutes: number;
  weeklyOffDays: number[];
};

/**
 * The next person in turn, or `undefined` when round robin is off or cannot be
 * used (the caller then uses the old method). `null` means it is on but there
 * is nobody eligible.
 */
export async function pickRoundRobinStaffId(): Promise<string | null | undefined> {
  try {
    const settings = (await db.$queryRaw<SettingsRow[]>`
      SELECT "roundRobinEnabled", "roundRobinSkipAbsent", "roundRobinCursor", "shiftStart", "shiftEnd", "graceMinutes", "weeklyOffDays"
      FROM "AttendanceSetting" WHERE id = 'default'`)[0];
    if (!settings?.roundRobinEnabled) return undefined;

    const eligible = (
      await db.staffUser.findMany({
        where: { isActive: true, jobRole: { in: [...LEAD_ELIGIBLE_JOB_ROLES] } },
        select: { id: true },
      })
    ).map((s) => s.id);
    if (eligible.length === 0) return null;

    let candidates = eligible;
    if (settings.roundRobinSkipAbsent) {
      const ist = new Date(Date.now() + IST_OFFSET_MS);
      const today = ist.toISOString().slice(0, 10);
      const [leave, holiday, present] = await Promise.all([
        db.$queryRaw<{ userId: string }[]>`
          SELECT "userId" FROM "LeaveRequest"
          WHERE state = 'APPROVED' AND "fromDate" <= ${today}::date AND "toDate" >= ${today}::date`,
        db.$queryRaw<{ id: string }[]>`SELECT id FROM "Holiday" WHERE date = ${today}::date`,
        db.$queryRaw<{ userId: string }[]>`
          SELECT "userId" FROM "Attendance" WHERE "workDate" = ${today}::date AND "checkOutAt" IS NULL`,
      ]);
      const workingDay = holiday.length === 0 && !settings.weeklyOffDays.includes(ist.getUTCDay());
      candidates = availablePeople({
        eligible,
        onLeave: new Set(leave.map((r) => r.userId)),
        checkedIn: new Set(present.map((r) => r.userId)),
        absenceCounts: absenceCounts({
          workingDay,
          minutesNow: ist.getUTCHours() * 60 + ist.getUTCMinutes(),
          shiftStart: settings.shiftStart,
          shiftEnd: settings.shiftEnd,
          graceMinutes: settings.graceMinutes,
        }),
      });
    }

    // Take the turn with a compare-and-swap on the cursor, so two leads arriving
    // at the same moment cannot both be given to the same person.
    let cursor = settings.roundRobinCursor;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const pick = nextInTurn(candidates, cursor);
      if (!pick) return null;
      const moved = await db.$executeRaw`
        UPDATE "AttendanceSetting" SET "roundRobinCursor" = ${pick}
        WHERE id = 'default' AND "roundRobinCursor" IS NOT DISTINCT FROM ${cursor}`;
      if (moved === 1) return pick;
      const fresh = await db.$queryRaw<{ roundRobinCursor: string | null }[]>`
        SELECT "roundRobinCursor" FROM "AttendanceSetting" WHERE id = 'default'`;
      cursor = fresh[0]?.roundRobinCursor ?? null;
    }
    return undefined;
  } catch (error) {
    console.error("Round-robin assignment unavailable, using least-loaded instead", error);
    return undefined;
  }
}
