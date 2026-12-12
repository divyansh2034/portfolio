/**
 * ALL site text lives here. Edit this file to change content; components only render it.
 * Source of truth: resume + GitHub READMEs. Don't add claims that aren't in those.
 */

export type Link = { label: string; href: string };

export type Role = { title: string; start: string; end: string };

export type Job = {
  org: string;
  location: string;
  roles: Role[];
  points: string[];
};

export type Project = {
  slug: string;
  name: string;
  hook: string;
  problem: string;
  built: string[];
  /** One result worth showing on the card, if the README has one. */
  highlight?: string;
  stack: string[];
  links: Link[];
};

export type SkillGroup = { name: string; items: string[] };

export const profile = {
  name: "Divyansh Agarwal",
  firstName: "Divyansh",
  role: "Software Developer",
  company: "Prosperr.io",
  location: "Bengaluru",
  tagline: "I build and ship mobile and full-stack products that real people use.",

  /**
   * Short facts that float in while you scroll through the 3D intro. Restated from Experience below.
   * `big` is the giant outlined word drifting behind the figure for that chapter.
   */
  highlights: [
    { big: "30K+", label: "React Native", text: "Own the expense-management app for 30K+ employees, from design to release." },
    { big: "92%", label: "IISc research", text: "Financial fraud detection; helped improve model accuracy up to 92%." },
    // Third on purpose: its chapter is the shot from behind him, where the GPS trail on the floor is in view.
    { big: "Kalman", label: "Kalman filter", text: "GPS reimbursements that pay for the route actually travelled." },
  ],

  /** Set `available: true` after you put a phone-free resume at public/resume.pdf. */
  resume: { href: "/resume.pdf", available: false },

  contact: {
    email: "div200417@gmail.com",
    github: "https://github.com/divyansh2034",
    linkedin: "https://linkedin.com/in/divy2004",
  },

  about: [
    "I'm a software developer at Prosperr.io in Bengaluru, where I own our React Native expense-management app end to end: from design handoff to release, and the on-call rotation after it.",
    "The work I enjoy most is where messy real-world data has to produce an exact answer, like turning jittery GPS traces into a payout that matches the trip.",
    "Outside work I build things to understand them: a village of LLM agents that forgets itself every night, or a tool that shows what a compiler pass does to your code.",
  ],

  experience: [
    {
      org: "Prosperr.io",
      location: "Bengaluru, India",
      roles: [
        {
          title: "Software Developer – Mobile (React Native), Expense Management",
          start: "Jul 2026",
          end: "Present",
        },
        { title: "Software Developer Intern", start: "Jan 2026", end: "Jun 2026" },
      ],
      points: [
        "Own the React Native expense-management app end to end for 30K+ employees: every feature from design handoff through API integration, releases and production monitoring.",
        "Built GPS-based travel reimbursement: an on-device Kalman filter smooths noisy GPS points and rejects drift jumps, so payouts match the route actually travelled instead of inflated readings.",
        "Built OCR bill scanning and guided claim-correction flows after finding that 78% of fixable rejected claims were never corrected; integrated AI checks (duplicate detection, anomaly and fraud-risk scoring) via REST APIs.",
        "Part of the production on-call rotation: triage incidents, ship hotfixes and follow through on root-cause fixes.",
      ],
    },
    {
      org: "Indian Institute of Science (IISc)",
      location: "Bengaluru, India",
      roles: [
        { title: "Research Intern – Financial Fraud Detection", start: "May 2025", end: "Jun 2025" },
      ],
      points: [
        "Developed financial fraud detection models using graph-based federated learning and differential privacy across distributed data sources.",
        "Improved model accuracy up to 92% on real-world banking datasets with the research team.",
      ],
    },
  ] satisfies Job[],

  featured: {
    eyebrow: "Featured work · Prosperr.io",
    title: "Fair payouts from noisy GPS",
    problem:
      "Phone GPS jitters, and now and then jumps far off the road. Add up raw points and the trip distance comes out inflated, so the payout does too.",
    solution:
      "I built GPS-based travel reimbursement with an on-device Kalman filter. It smooths the noisy points and rejects drift jumps, so the payout matches the route actually travelled.",
    stack: ["React Native", "TypeScript", "Kalman filter", "REST APIs"],
    visualNote: "Illustration with made-up data and a simplified filter, not production code.",
  },

  projects: [
    {
      slug: "the-dreaming",
      name: "The Dreaming",
      hook: "A village of LLM agents that forgets itself every night, and a detective game: find the one who remembers.",
      problem:
        "If a society loses its memory every cycle, does the same society re-form, or drift into something unrecognizable?",
      built: [
        "Two dozen agents walk between six places and form bonds, alliances and rivalries; roles, coups, exiles and rumors emerge from the relationship graph.",
        "Each 'wake' wipes memory with tunable lossy carryover (traits, memories of specific people, and the chance of misremembering who).",
        "Stability metrics between cycles (cosine similarity, Adjusted Rand Index) and a carryover sweep.",
        "A traitor detective game, a 3D village diorama, and in-character chat with any agent via a local LLM streamed over SSE.",
      ],
      highlight:
        "Relational memory brings the same pairs back (pair similarity 0.17 → 0.79), but factions still don't re-form (ARI stays near 0).",
      stack: ["Python", "FastAPI", "NetworkX", "scikit-learn", "React 19", "React Three Fiber", "Ollama"],
      links: [{ label: "GitHub", href: "https://github.com/divyansh2034/the-dreaming" }],
    },
    {
      slug: "llvm-ir-diff-visualizer",
      name: "LLVM IR Diff Visualizer",
      hook: "See exactly what an LLVM optimization pass does to your C++ code.",
      problem:
        "Pass documentation is abstract. It's hard to picture what mem2reg or dce actually changes in real IR.",
      built: [
        "Pipeline: clang++ to clean -O0 IR, run the chosen pass with opt, then diff before and after.",
        "Metrics on what changed: instruction count, loads and stores eliminated, basic blocks.",
        "Optional plain-English explanation from an LLM, and a self-contained HTML report.",
        "Supports 7 passes, including mem2reg, dce, instcombine, simplifycfg and gvn; web UI and CLI.",
      ],
      stack: ["Python", "LLVM (clang, opt)", "Streamlit", "Click", "Cohere"],
      links: [{ label: "GitHub", href: "https://github.com/divyansh2034/llvm-ir-diff-visualizer" }],
    },
    {
      slug: "github-issue-triage-ai",
      name: "GitHub Issue Triage AI",
      hook: "Paste a GitHub issue, get a structured triage report in one click.",
      problem: "Maintainers spend a lot of time reading and labelling every new issue.",
      built: [
        "FastAPI backend fetches the issue and its comments from the GitHub API and asks an LLM for strict JSON.",
        "Malformed LLM output is extracted, repaired and validated against a Pydantic schema.",
        "Report: summary, type, priority with reasoning, suggested labels and likely user impact.",
        "Handles edge cases: invalid URLs, repos with issues disabled, very long issue bodies, backend down.",
      ],
      stack: ["Python", "FastAPI", "Pydantic", "Streamlit", "Hugging Face Inference"],
      links: [{ label: "GitHub", href: "https://github.com/divyansh2034/github-issue-triage-ai" }],
    },
    {
      slug: "threat-intelligence-system",
      name: "Threat Intelligence System",
      hook: "Scan a URL against four threat feeds, and auto-block it if it's dangerous.",
      problem:
        "Checking a suspicious URL across threat feeds by hand is slow, and blocking it is a separate manual step.",
      built: [
        "Checks URLs against VirusTotal, PhishTank, URLhaus and OpenPhish.",
        "Automatic DNS sinkhole for high-severity URLs (severity 8+), activating in under a second.",
        "Security dashboard with incident reports and sinkhole logs, backed by MySQL.",
        "Role-based access for admins and reviewers.",
      ],
      stack: ["Python", "Streamlit", "MySQL", "VirusTotal API", "DNS sinkhole"],
      links: [
        {
          label: "GitHub",
          href: "https://github.com/divyansh2034/Cyber-Security-Threat-Intelligence-System",
        },
      ],
    },
    {
      slug: "virtuwave",
      name: "VirtuWave",
      hook: "Play piano and drums in the air, using only your webcam.",
      problem: "Making music normally needs an instrument or a MIDI keyboard.",
      built: [
        "Real-time hand tracking with MediaPipe.",
        "Air piano: 12 notes mapped to screen zones, played with your index finger.",
        "Drum kit: 8 pads triggered by a fast downward swipe.",
        "Runs smoothly on budget laptops.",
      ],
      stack: ["Python", "OpenCV", "MediaPipe", "Pygame"],
      links: [{ label: "GitHub", href: "https://github.com/divyansh2034/VirtuWave" }],
    },
  ] satisfies Project[],

  skills: [
    {
      name: "Mobile & Frontend",
      items: ["React Native", "React", "TypeScript", "JavaScript", "Redux", "HTML", "CSS"],
    },
    {
      name: "Backend & Data",
      items: ["Python", "FastAPI", "REST APIs", "PostgreSQL", "MySQL", "Redis", "Kafka", "SQL"],
    },
    { name: "AI & ML", items: ["LLMs / Ollama", "OCR", "OpenCV", "TensorFlow"] },
    {
      name: "Tools & Other",
      items: ["Docker", "Git", "Postman", "Linear", "Metabase", "C++", "Java", "System Design", "DSA"],
    },
  ] satisfies SkillGroup[],

  education: {
    school: "RV College of Engineering (RVCE)",
    degree: "B.E. in Computer Science",
    years: "2022 – 2026",
    grade: "CGPA 8.81",
  },

  achievements: ["Campus Winner, Hult Prize 2023", "Top 8 Finalist, Hult Prize Dubai Semifinals"],

  seo: {
    title: "Divyansh Agarwal · Software Developer",
    description:
      "Software developer at Prosperr.io, Bengaluru. I build and ship mobile and full-stack products that real people use: React Native, TypeScript, Python, FastAPI.",
    /**
     * Absolute site URL, used for social preview images, canonical link and sitemap.
     * 1. NEXT_PUBLIC_SITE_URL if you set it (e.g. a custom domain)
     * 2. on Vercel: the project's production domain (Vercel sets this variable automatically)
     * 3. local dev
     */
    url:
      process.env.NEXT_PUBLIC_SITE_URL ??
      (process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
        : "http://localhost:3000"),
  },
} as const;

export type Profile = typeof profile;
