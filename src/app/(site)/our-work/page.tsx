import type { Metadata } from "next";
import Image from "next/image";
import { MapPin } from "lucide-react";
import { getWorkStories } from "@/lib/content/siteContent";

// Filled from the CRM, so it must reflect changes made there (the CRM asks this
// site to refresh the page after each edit).
export async function generateMetadata(): Promise<Metadata> {
  const stories = await getWorkStories();
  return {
    title: "Our Work | Snapingo",
    description: "Trips we have planned and looked after: stories from travellers who journeyed with Snapingo.",
    alternates: { canonical: "/our-work" },
    // Nothing to read yet: keep it out of search results until there is.
    ...(stories.length === 0 && { robots: { index: false, follow: true } }),
  };
}

export default async function OurWorkPage() {
  const stories = await getWorkStories();

  return (
    <>
      <section className="relative overflow-hidden bg-ink-950 pb-14 pt-32 sm:pb-20 sm:pt-40">
        <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-brand-600/30 blur-3xl" />
        <div className="container-app relative">
          <h1 className="max-w-3xl font-heading text-4xl font-bold leading-[1.05] text-white sm:text-5xl lg:text-6xl 3xl:text-7xl">
            Trips we have <span className="text-gradient-brand">made happen</span>
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-ink-100 3xl:text-xl">
            A look at journeys we planned and looked after, from weekend breaks to family holidays.
          </p>
        </div>
      </section>

      <section className="py-14 sm:py-20">
        <div className="container-app">
          {stories.length === 0 ? (
            <p className="mx-auto max-w-md text-center text-lg text-ink-900">We are putting this page together. Please check back soon.</p>
          ) : (
            <ul className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
              {stories.map((s) => (
                <li key={s.id} className="group flex flex-col overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-brand">
                  <div className="relative aspect-[4/3] bg-ink-50">
                    <Image
                      src={s.photo}
                      alt={s.title}
                      fill
                      sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
                      className="object-cover"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    {(s.destination || s.when) && (
                      <p className="flex items-center gap-1.5 text-sm font-semibold text-brand-600">
                        {s.destination && (
                          <>
                            <MapPin className="h-4 w-4" aria-hidden />
                            {s.destination}
                          </>
                        )}
                        {s.destination && s.when && <span className="text-ink-300">·</span>}
                        {s.when}
                      </p>
                    )}
                    <h2 className="mt-1 font-heading text-xl font-bold text-ink-900">{s.title}</h2>
                    <p className="mt-3 whitespace-pre-line text-base leading-relaxed text-ink-900">{s.description}</p>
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
