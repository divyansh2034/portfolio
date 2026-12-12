import { profile } from "@/data/profile";
import { Nav } from "@/components/ui/Nav";
import { Hero } from "@/components/sections/Hero";
import { About } from "@/components/sections/About";
import { Experience } from "@/components/sections/Experience";
import { FeaturedWork } from "@/components/sections/FeaturedWork";
import { Projects } from "@/components/sections/Projects";
import { Skills } from "@/components/sections/Skills";
import { Contact } from "@/components/sections/Contact";
import { SceneLoader } from "@/components/three/SceneLoader";
import { ScrollReveal } from "@/components/ScrollReveal";
import { Cursor } from "@/components/ui/Cursor";
import { IntroWords } from "@/components/ui/IntroWords";

/** Structured data so search engines understand this page is about a person. */
const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: profile.name,
  jobTitle: profile.role,
  worksFor: { "@type": "Organization", name: profile.company },
  address: { "@type": "PostalAddress", addressLocality: profile.location, addressCountry: "IN" },
  alumniOf: { "@type": "CollegeOrUniversity", name: profile.education.school },
  url: profile.seo.url,
  email: `mailto:${profile.contact.email}`,
  sameAs: [profile.contact.github, profile.contact.linkedin],
};

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd).replace(/</g, "\\u003c") }}
      />
      {/* Before the 3D canvas, so the canvas (and the figure) paints on top of the giant words. */}
      <IntroWords />
      <SceneLoader />
      <ScrollReveal />
      <Cursor />
      <Nav />
      <main id="main" className="relative z-10">
        <Hero />
        <About />
        <Experience />
        <FeaturedWork />
        <Projects />
        <Skills />
        <Contact />
      </main>
    </>
  );
}
