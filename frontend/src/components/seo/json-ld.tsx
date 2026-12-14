import { SITE_URL } from "@/lib/data";
import { JEPARLA_URL, JOB_TITLE, NAME_SPELLINGS, PERSON_IMAGE, SITE_ALT_NAMES, SITE_NAME } from "@/lib/identity";
import type { Profile, Project } from "@/lib/types";

/** schema.org Person node shared by the home and /about pages. */
function personNode(profile: Profile, locale: "az" | "en") {
  const c = profile.contacts;
  const sameAs = [
    ...new Set(
      [c.github, c.linkedin, c.instagram && `https://www.instagram.com/${c.instagram}/`, ...(profile.socials ?? []).map((s) => s.url), JEPARLA_URL].filter(
        (u): u is string => !!u,
      ),
    ),
  ];
  return {
    "@type": "Person",
    "@id": `${SITE_URL}/#person`,
    name: profile.name,
    // the site's slug too, so "antiqa-portfolio" searches tie the site to her
    alternateName: [...NAME_SPELLINGS.filter((n) => n !== profile.name), SITE_ALT_NAMES[0]],
    jobTitle: JOB_TITLE,
    image: PERSON_IMAGE,
    description: profile.about[locale],
    url: SITE_URL,
    homeLocation: { "@type": "Place", name: profile.location.en },
    knowsAbout: profile.skills,
    knowsLanguage: ["az", "en"],
    alumniOf: profile.education.map((e) => ({ "@type": "EducationalOrganization", name: e.place })),
    // current jobs (period ends in "Present") → worksFor; every role → hasOccupation
    worksFor: (profile.experience ?? [])
      .filter((e) => /present/i.test(e.period.en))
      .map((e) => ({ "@type": "Organization", name: e.place })),
    hasOccupation: (profile.experience ?? []).map((e) => ({
      "@type": "Occupation",
      name: e.title.en,
      description: e.summary.en || undefined,
    })),
    sameAs,
  };
}

function LdScript({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

/** Structured data for search and AI answer engines (Person + WebSite + list of source code). */
export function JsonLd({ profile, projects, locale }: { profile: Profile; projects: Project[]; locale: "az" | "en" }) {
  const person = personNode(profile, locale);
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      person,
      { "@type": "WebSite", "@id": `${SITE_URL}/#site`, url: SITE_URL, name: SITE_NAME, alternateName: [...SITE_ALT_NAMES, profile.name], inLanguage: ["az", "en"], author: { "@id": `${SITE_URL}/#person` } },
      {
        "@type": "ProfilePage",
        url: `${SITE_URL}/${locale}`,
        inLanguage: locale,
        mainEntity: { "@id": `${SITE_URL}/#person` },
      },
      {
        "@type": "ItemList",
        name: "Projects",
        itemListElement: projects.map((p, i) => ({
          "@type": "ListItem",
          position: i + 1,
          item: {
            "@type": "SoftwareSourceCode",
            name: p.title,
            description: p.summary?.[locale] || p.description || undefined,
            codeRepository: p.repoUrl || undefined,
            url: p.demoUrl ?? (p.repoUrl || undefined),
            programmingLanguage: p.languages.map((l) => l.name),
            dateCreated: p.createdAt ?? undefined,
            dateModified: p.pushedAt ?? undefined,
            author: { "@id": `${SITE_URL}/#person` },
          },
        })),
      },
    ],
  };
  return <LdScript data={data} />;
}

/** /about: an AboutPage whose main entity is the same Person as on the home page. */
export function AboutJsonLd({
  profile,
  locale,
  name,
  faq,
}: {
  profile: Profile;
  locale: "az" | "en";
  name: string;
  /** the exact visible FAQ text on /about (FAQPage must match what readers see) */
  faq: { q: string; a: string }[];
}) {
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      personNode(profile, locale),
      {
        "@type": "AboutPage",
        url: `${SITE_URL}/${locale}/about`,
        name,
        inLanguage: locale,
        isPartOf: { "@id": `${SITE_URL}/#site` },
        mainEntity: { "@id": `${SITE_URL}/#person` },
      },
      {
        "@type": "FAQPage",
        url: `${SITE_URL}/${locale}/about#faq`,
        inLanguage: locale,
        mainEntity: faq.map((x) => ({
          "@type": "Question",
          name: x.q,
          acceptedAnswer: { "@type": "Answer", text: x.a },
        })),
      },
    ],
  };
  return <LdScript data={data} />;
}
