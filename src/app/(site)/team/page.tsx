import type { Metadata } from "next";
import Image from "next/image";
import { getTeamMembers } from "@/lib/content/siteContent";

// Filled from the CRM, so it must reflect changes made there (the CRM asks this
// site to refresh the page after each edit).
export async function generateMetadata(): Promise<Metadata> {
  const people = await getTeamMembers();
  return {
    title: "Our Team | Snapingo",
    description: "Meet the people behind Snapingo, the travel experts who plan and look after your trips.",
    alternates: { canonical: "/team" },
    // Nothing to read yet: keep it out of search results until there is.
    ...(people.length === 0 && { robots: { index: false, follow: true } }),
  };
}

export default async function TeamPage() {
  const people = await getTeamMembers();

  return (
    <>
      <section className="relative overflow-hidden bg-ink-950 pb-14 pt-32 sm:pb-20 sm:pt-40">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand-600/30 blur-3xl" />
        <div className="container-app relative">
          <h1 className="max-w-3xl font-heading text-4xl font-bold leading-[1.05] text-white sm:text-5xl lg:text-6xl 3xl:text-7xl">
            The people behind <span className="text-gradient-brand">your trip</span>
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-ink-100 3xl:text-xl">
            Real people plan every Snapingo journey and stay with you until you are back home.
          </p>
        </div>
      </section>

      <section className="py-14 sm:py-20">
        <div className="container-app">
          {people.length === 0 ? (
            <p className="mx-auto max-w-md text-center text-lg text-ink-900">We are putting this page together. Please check back soon.</p>
          ) : (
            <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {people.map((p) => (
                <li key={p.id} className="group overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-brand">
                  <div className="relative aspect-[4/5] bg-ink-50">
                    <Image
                      src={p.photo}
                      alt={`${p.name}, ${p.role}`}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, (max-width: 1280px) 33vw, 25vw"
                      className="object-cover"
                    />
                  </div>
                  <div className="p-5">
                    <h2 className="font-heading text-xl font-bold text-ink-900">{p.name}</h2>
                    <p className="mt-0.5 text-sm font-semibold text-brand-600">{p.role}</p>
                    {p.bio && <p className="mt-3 text-base leading-relaxed text-ink-900">{p.bio}</p>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </>
  );
}
