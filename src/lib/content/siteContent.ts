import "server-only";
import { db } from "@/lib/db";

// What the "Our Team" and "Our Work" pages show. The entries are written in the
// CRM; only the ones marked "Show on the website" come through here.

export type TeamMemberView = { id: string; name: string; role: string; bio: string | null; photo: string };
export type WorkStoryView = { id: string; title: string; destination: string | null; description: string; photo: string; when: string | null };

export async function getTeamMembers(): Promise<TeamMemberView[]> {
  const rows = await db.teamMember.findMany({
    where: { isPublished: true },
    orderBy: [{ order: "asc" }, { createdAt: "asc" }],
  });
  return rows.map((r) => ({ id: r.id, name: r.name, role: r.role, bio: r.bio, photo: r.photo }));
}

/** "Dec 2025" for a trip date, or null when none was given. */
export function monthYear(date: Date | null): string | null {
  return date ? date.toLocaleDateString("en-IN", { month: "short", year: "numeric", timeZone: "UTC" }) : null;
}

export async function getWorkStories(): Promise<WorkStoryView[]> {
  const rows = await db.workStory.findMany({
    where: { isPublished: true },
    orderBy: [{ order: "asc" }, { createdAt: "asc" }],
  });
  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    destination: r.destination,
    description: r.description,
    photo: r.photo,
    when: monthYear(r.tripDate),
  }));
}
