import { profile } from "@/data/profile";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { MagneticTags } from "@/components/ui/MagneticTags";

export function Skills() {
  return (
    <section
      id="skills"
      data-section="skills"
      aria-labelledby="skills-title"
      className="mx-auto max-w-6xl px-6 py-28 md:py-40"
    >
      <SectionHeading id="skills-title" index="05" eyebrow="Skills" title="What I work with" />
      <MagneticTags groups={profile.skills} />
    </section>
  );
}
