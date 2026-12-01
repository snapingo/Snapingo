import { NextRequest, NextResponse } from "next/server";

// Next.js 16 renamed middleware.ts -> proxy.ts (same mechanics, new name).
//
// This project is the public website only. Sign-in, the admin panel and the
// staff panel moved to the CRM at crm.snapingo.com, so any old bookmark to
// them is sent there. Issuing the redirect here (before anything renders) is
// what makes it reach every client, including curl and bots.

const CRM_ORIGIN = "https://crm.snapingo.com";

// The only hostnames this site should ever be reached at in production. A
// mismatch (e.g. a third-party clone/mirror whose DNS happens to point at this
// deployment) is bounced to the canonical domain instead of being served.
// Scoped to VERCEL_ENV === "production" so it never interferes with Vercel's
// per-branch/PR preview URLs or local dev.
const allowedProductionHosts = new Set(["snapingo.com", "www.snapingo.com", "snapingo.vercel.app"]);

const movedPrefixes = ["/admin", "/staff"];

export default function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  if (process.env.VERCEL_ENV === "production" && !allowedProductionHosts.has(req.nextUrl.hostname)) {
    return NextResponse.redirect(new URL(pathname + search, "https://snapingo.com"), 308);
  }

  // The old admin file-download and upload endpoints went with the panel.
  if (pathname === "/api/admin" || pathname.startsWith("/api/admin/")) {
    return new NextResponse("This endpoint moved to the CRM.", { status: 410 });
  }

  if (pathname === "/login") return NextResponse.redirect(`${CRM_ORIGIN}/admin/login`, 308);

  if (movedPrefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    return NextResponse.redirect(`${CRM_ORIGIN}${pathname}${search}`, 308);
  }

  return NextResponse.next();
}

export const config = {
  // Broad on purpose: the host check must run for every page. Static assets and
  // the image optimizer are excluded so this adds no latency to CSS/JS/images.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)"],
};
