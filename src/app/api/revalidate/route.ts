import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";

// Lets the CRM (crm.snapingo.com, a separate deployment) refresh pages of this
// site after a content edit. Without it, the prerendered homepage and blog
// would keep showing the old content until the next deploy.
//
// Protected by a shared secret (REVALIDATE_SECRET, the same value in both
// projects), compared in constant time. Only public pages can be refreshed:
// never /api and never the old panel prefixes.

const MAX_PATHS = 30;
const FORBIDDEN_PREFIXES = ["/api", "/admin", "/staff", "/login"];

function secretMatches(given: string | null): boolean {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret || !given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(secret);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function isPublicPath(path: unknown): path is string {
  return (
    typeof path === "string" &&
    path.startsWith("/") &&
    path.length <= 200 &&
    !path.includes("..") &&
    !FORBIDDEN_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`))
  );
}

export async function POST(request: NextRequest) {
  if (!process.env.REVALIDATE_SECRET) {
    return NextResponse.json({ error: "Not configured" }, { status: 503 });
  }
  if (!secretMatches(request.headers.get("x-revalidate-secret"))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: { paths?: { path?: unknown; type?: unknown }[] };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Body must be JSON" }, { status: 400 });
  }
  const items = Array.isArray(body.paths) ? body.paths.slice(0, MAX_PATHS) : [];
  const refreshed: string[] = [];
  for (const item of items) {
    if (!isPublicPath(item?.path)) continue;
    revalidatePath(item.path, "page");
    refreshed.push(item.path);
  }
  // On Vercel a prerendered page is only reliably purged by refreshing from the
  // root layout: the "page" kind does not clear the cached copy of "/", and a
  // "layout" kind on a path with no layout of its own (like /our-work) clears
  // nothing. Pages are rebuilt on their next visit, and content edits are rare,
  // so refreshing the whole site once per request is the safe choice.
  if (refreshed.length > 0) revalidatePath("/", "layout");
  return NextResponse.json({ refreshed });
}
