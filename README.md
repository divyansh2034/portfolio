# Divyansh Agarwal · Portfolio

Personal portfolio with a cinematic 3D intro. A human figure drawn in glowing lime contour lines stands in a pinned, full-screen scene; scrolling flies the camera around him and makes him walk, jog or sprint, while his head follows your cursor (or your phone's tilt). Click him to make him jump or point at you; leave him alone and he dances.

**Stack:** Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · three.js via React Three Fiber + drei · GSAP ScrollTrigger · zustand. Static site with no backend, deployable to Vercel's free tier.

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
| Cards that float in during the 3D intro | `highlights` |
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

- `src/components/three/Scene.tsx` (rim light color)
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
public/models/figure.glb    the 3D figure with its animations (440 KB)
├─ components/
│  ├─ sections/             Hero, About, Experience, FeaturedWork, Projects, Skills, Contact
│  ├─ three/
│  │  ├─ SceneLoader.tsx    decides when to load the 3D (see Performance)
│  │  ├─ Scene.tsx          canvas, lights, camera rig
│  │  ├─ Figure.tsx         loads the model; look-at, reactions, walking with the scroll
│  │  ├─ lineMaterial.ts    the contour-line shader
│  │  └─ Floor.tsx          grid floor that slides under his feet
│  ├─ ui/                   Nav, Button, Cursor, TiltCard, MagneticTags, KalmanVisual, loaders
│  └─ ScrollReveal.tsx      GSAP ScrollTrigger fade-in reveals
└─ lib/
   ├─ store.ts              shared state between the page and the 3D scene (zustand)
   ├─ input.ts              mouse and gyroscope → "where to look"
   ├─ choreo.ts             the intro's camera path, keyed to scroll progress
   ├─ kalman.ts             the Kalman filter used by the GPS demo
   └─ useReducedMotion.ts   media-query hooks
```

---

## The 3D intro

**Source and license:** the body is "Superhero Male" from [Universal Base Characters](https://quaternius.com/packs/universalbasecharacters.html) and the animations come from the [Universal Animation Library](https://quaternius.com/packs/universalanimationlibrary.html), both by Quaternius, free versions. License: **CC0 1.0** (public domain), so no attribution is required; the footer credits it anyway.

**How the file was prepared** (with [glTF-Transform](https://gltf-transform.dev)): both packs use the same skeleton, so 10 clips (Idle, Talking idle, Walk, Jog, Sprint, Jump start/loop/land, Dance, Interact) were copied onto the body by bone name. Bone *translations* were skipped (except the pelvis) so the clips can't stretch this body to the library mannequin's proportions. Textures were dropped (the shader draws everything), then duplicate data removed and the file meshopt-compressed: 440 KB. drei's `useGLTF` decodes meshopt on its own.

**The look** ([`lineMaterial.ts`](src/components/three/lineMaterial.ts)): a custom shader draws thin lime rings around a near-black body, plus a glow on the edges and a slow band of light moving up. Rings are measured on the model's rest pose, so they stay painted on while he moves. In the rest pose his arms point sideways, so the arms use distance from the body instead of height, which keeps their stripes as rings too.

**How it plays** ([`Figure.tsx`](src/components/three/Figure.tsx), [`lib/choreo.ts`](src/lib/choreo.ts)):

- **Pinned intro:** the hero section is 6 screens tall and its content is `position: sticky`. Scroll progress through it (0 → 1) drives a camera path with 7 keyframes: low angle looking up at him → close-up of his face → his right side → over his shoulder → his left side (a full circle) → in front → up and away, as the scene fades out and About scrolls in. Once faded, the canvas stops rendering.
- **Walks with the scroll:** scroll speed picks his gait (walk, jog, sprint) and the grid floor slides under him at a matching pace. Stop scrolling and he goes back to idle.
- **Highlight cards:** the title moves out and three cards from `profile.highlights` float in and out, scrubbed to the same scroll progress with GSAP ScrollTrigger.
- **Look-at:** every frame the cursor becomes a point in 3D space between him and the camera, and his chest, neck and head bones turn toward it (head most), on top of whatever animation is playing.
- **Click / tap:** alternates a jump and pointing at you.
- **Idle:** after 3 s with no mouse movement or scrolling he dances or talks to himself, then waits 8–12 s before the next one.
- **Mobile:** same intro with a camera path framed for a tall screen; text sits under him. He follows the gyroscope; iPhone/iPad need one tap on "Tilt your phone to look around" (Apple requires permission). Without tilt data his gaze drifts slowly on its own.
- **Reduced motion:** a normal one-screen hero with the cards in a row, a still camera, no walking, dancing or jumps, and no moving light band. A click makes him point. He still turns toward the cursor, slowly.

To tweak it: camera keyframes are `DESKTOP` / `MOBILE` in `choreo.ts`; gait speeds, clip timings and the click cycle are constants at the top of `Figure.tsx`; card timing is the intro timeline in [`ScrollReveal.tsx`](src/components/ScrollReveal.tsx); intro length is `h-[600vh]` in `Hero.tsx`.

---

## Performance

Lighthouse (production build on localhost, Lighthouse defaults), Performance / Accessibility / Best Practices / SEO: **100 / 100 / 100 / 100** on desktop and **99 / 100 / 100 / 100** on mobile (4 of 5 runs; the first run after a server restart scored lower). What made the difference, found with Chrome traces:

- **three.js loads lazily:** it's in its own chunk (~900 KB minified), loaded once the browser is idle after the first paint (at most 1 s later), so the text and buttons are usable first. The 3D scene fades in when ready (mobile blocking time ~110–140 ms on a throttled CPU).
- **No WebGL "support test":** creating a throwaway WebGL context to check support cost ~1.3 s of main-thread time. An error boundary handles failure instead.
- **The Kalman canvas starts only when it's near the screen:** creating its context during load cost ~300 ms.
- **Cheap grain:** a 5.5 KB noise tile in the background instead of a full-screen SVG filter overlay. There's also no `backdrop-filter` blur: together these cut load-time main-thread work from ~560 ms to ~150 ms.
- **Rendering:** pixel ratio capped at 2 and lowered automatically on slow GPUs (drei `PerformanceMonitor`). The canvas stops rendering once the intro is over. Mouse moves never cause React re-renders (they're read from a plain object inside the render loop).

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
