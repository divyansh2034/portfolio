# Divyansh Agarwal · Portfolio

Personal portfolio with an interactive 3D hero. A toon character follows your cursor (or your phone's tilt), blinks, fidgets when you stop moving, reacts when you click it, and walks between sections as you scroll.

**Stack:** Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · three.js via React Three Fiber + drei · GSAP ScrollTrigger · Lenis · zustand. Static site with no backend, deployable to Vercel's free tier.

---

## Run it locally

Needs **Node.js 20.9 or newer** (`node -v` to check).

```bash
npm install
npm run dev        # http://localhost:3000, with hot reload
```

Other scripts:

| Command | What it does |
| --- | --- |
| `npm run build` | Production build (also type-checks) |
| `npm start` | Serve the production build on port 3000 (run `build` first) |
| `npm run lint` | ESLint, including the React Compiler rules |

To test the real thing (smooth scroll, lazy 3D, Lighthouse), use `npm run build && npm start`. Dev mode is slower by design.

---

## Edit your content

**All text lives in one file: [`src/data/profile.ts`](src/data/profile.ts).** Components only display it, so you never need to touch them to change wording.

| What | Where in `profile.ts` |
| --- | --- |
| Name, role, tagline | top-level `name`, `role`, `company`, `location`, `tagline` |
| About paragraphs | `about` (one string per paragraph) |
| Jobs | `experience`: each job has `roles` (title + dates) and `points` (bullets) |
| Kalman deep-dive card | `featured` |
| Project cards | `projects`: the first one is shown full width |
| Skill tags | `skills`: groups of tags |
| Education, awards | `education`, `achievements` |
| Email and social links | `contact` |
| Page title and description for Google / link previews | `seo` |

### Turn on the resume button

The resume buttons are hidden until there is a file to download.

1. Put your PDF at `public/resume.pdf`. Use a version **without your phone number**: this site is public.
2. In `profile.ts`, set `resume: { href: "/resume.pdf", available: true }`.

### Add a project

Copy one of the objects in `projects` and change the fields. `slug` must be unique. `highlight` is optional (the green box for a key result).

### Change the accent color

The lime accent (`#c8ff3c`) is defined in [`src/app/globals.css`](src/app/globals.css) (`--color-accent`), and all Tailwind classes such as `text-accent` follow it. A few places can't read CSS variables, so change these by hand too:

- `src/components/three/toon.ts` (`PALETTE.accent`) and `src/components/three/Scene.tsx` (rim light color)
- `src/components/ui/KalmanVisual.tsx` (`ACCENT` and one `rgba(200,255,60,…)`)
- `src/components/ui/TiltCard.tsx` and `src/components/sections/Experience.tsx` (`rgb(200 255 60 …)`)
- `src/app/globals.css` (background glow `rgb(200 255 60 / 0.07)`)
- `src/app/opengraph-image.tsx` and `src/app/icon.svg`

---

## How the project is organised

```
src/
├─ app/
│  ├─ layout.tsx            fonts, <head> metadata
│  ├─ page.tsx              section order, structured data (JSON-LD)
│  ├─ globals.css           design tokens (colors, fonts), grain background
│  ├─ opengraph-image.tsx   social preview image, generated at build time
│  ├─ icon.svg · robots.ts · sitemap.ts
├─ data/profile.ts          ← all content
├─ components/
│  ├─ sections/             Hero, About, Experience, FeaturedWork, Projects, Skills, Contact
│  ├─ three/
│  │  ├─ SceneLoader.tsx    decides when to load the 3D (see Performance)
│  │  ├─ Scene.tsx          canvas, lights, camera rig
│  │  ├─ Character.tsx      the character and all its animation
│  │  └─ toon.ts            cel-shading materials and colors
│  ├─ ui/                   Nav, Button, Cursor, TiltCard, MagneticTags, KalmanVisual, loaders
│  └─ SmoothScroll.tsx      Lenis + ScrollTrigger: active section and fade-in reveals
└─ lib/
   ├─ store.ts              shared state between the page and the 3D scene (zustand)
   ├─ input.ts              mouse and gyroscope → "where to look"
   ├─ layout.ts             where the character stands in each section
   ├─ kalman.ts             the Kalman filter used by the GPS demo
   └─ useReducedMotion.ts   media-query hooks
```

---

## The 3D character

**Source and license:** the character is original and built entirely in code from three.js primitives (spheres, capsules, tori) in [`Character.tsx`](src/components/three/Character.tsx). There is **no downloaded model, texture or asset**, so there's no third-party license to credit, and nothing to compress with Draco or meshopt.

Why build it in code instead of loading a free GLB: free rigged models (e.g. Quaternius, Kenney) usually paint the eyes onto the texture, so the eyes can't move separately to follow the cursor or blink. Separate eye meshes make that easy, and the model costs 0 KB to download.

How it moves:

- **Look-at:** each body part is a nested group with its pivot at the joint (neck → head → eyes, shoulder → elbow → hand). Every frame, the cursor's screen position becomes a yaw/pitch angle. The eyes reach it fastest, then the head, then the upper body, all with damping (`THREE.MathUtils.damp`), so nothing snaps.
- **Idle:** breathing (torso scale), weight shift (sway), random blinks. After 3 s with no movement it plays a "look around" or "wave".
- **Click / tap:** alternates a jump (squash and stretch) and a wave.
- **Scroll:** [`lib/layout.ts`](src/lib/layout.ts) gives a position, size, body turn and pose for each section, lined up with the HTML layout. In Work, Projects and Skills the character steps off-screen and the canvas stops rendering.
- **Mobile:** follows the gyroscope. iPhone/iPad need one tap on "Tilt your phone to look around" (Apple requires permission). Without tilt data it moves slowly on its own.
- **Reduced motion:** if the OS setting is on, there's no breathing, idle moves, jumps, smooth scroll, reveal animations or custom cursor. The character still looks toward the cursor, slowly.

To tweak timings, look for the constants at the top of `Character.tsx` (`DURATION`, `LOOK_PATH`) and the `damp(...)` speeds inside `useFrame`.

---

## Performance

Lighthouse (production build on localhost, Lighthouse defaults): **100 / 100 / 100 / 100** (Performance, Accessibility, Best Practices, SEO) on both the desktop and mobile presets. What made the difference, found with Chrome traces:

- **three.js loads lazily:** it's in its own chunk (~900 KB minified), downloaded in the background and started on the visitor's first mouse move, tap, scroll or key press (or after 4 s), so the text and buttons are usable first.
- **No WebGL "support test":** creating a throwaway WebGL context to check support cost ~1.3 s of main-thread time. An error boundary handles failure instead.
- **The Kalman canvas starts only when it's near the screen:** creating its context during load cost ~300 ms.
- **Cheap grain:** a 5.5 KB noise tile in the background instead of a full-screen SVG filter overlay. There's also no `backdrop-filter` blur: together these cut load-time main-thread work from ~560 ms to ~150 ms.
- **Rendering:** pixel ratio capped at 2 and lowered automatically on slow GPUs (drei `PerformanceMonitor`). The canvas stops rendering while the character is off-screen. Mouse moves never cause React re-renders (they're read from a plain object inside the render loop).

These numbers come from headless Chrome with software rendering. Check real devices after deploying, using [PageSpeed Insights](https://pagespeed.web.dev/) and the Performance panel in Chrome DevTools.

---

## Deploy to Vercel (free)

### 1. Put the code on GitHub

Create an **empty** repository on GitHub (no README or .gitignore, since this project already has them), then:

```bash
git add -A
git commit -m "Portfolio site"
git branch -M main
git remote add origin https://github.com/<your-username>/<repo-name>.git
git push -u origin main
```

### 2. Import it in Vercel

1. Sign in at [vercel.com](https://vercel.com) with your GitHub account (the Hobby plan is free).
2. **Add New… → Project**, then pick the repository and click **Import**.
3. Vercel detects Next.js automatically. Keep the defaults (build command `next build`, no root directory change) and click **Deploy**.
4. After about a minute you get a URL like `https://<project>.vercel.app`.

No environment variables are required: the site uses Vercel's automatic production domain for social previews and the sitemap.

### 3. (Optional) Custom domain

1. In the project: **Settings → Domains → Add**, then follow the DNS instructions for your domain registrar.
2. **Settings → Environment Variables:** add `NEXT_PUBLIC_SITE_URL` = `https://yourdomain.com` for Production.
3. **Deployments → ⋯ → Redeploy**, so the new URL is built into the page.

### 4. Updating the site

Every `git push` to `main` deploys automatically. Pushes to other branches get their own preview URL.

### 5. Check after the first deploy

- Paste your URL into [PageSpeed Insights](https://pagespeed.web.dev/).
- Check the link preview: paste the URL into a LinkedIn post draft or [opengraph.xyz](https://www.opengraph.xyz/). It should show the dark card with your name.
- Open it on your phone and try tilt and tap.

<details>
<summary>Alternative: deploy from the terminal</summary>

```bash
npx vercel          # first run: log in and link the project, creates a preview deploy
npx vercel --prod   # deploy to production
```

</details>
