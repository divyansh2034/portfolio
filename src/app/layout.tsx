import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import { profile } from "@/data/profile";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });
const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(profile.seo.url),
  title: profile.seo.title,
  description: profile.seo.description,
  authors: [{ name: profile.name, url: profile.contact.github }],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    title: profile.seo.title,
    description: profile.seo.description,
    siteName: profile.name,
  },
  twitter: {
    card: "summary_large_image",
    title: profile.seo.title,
    description: profile.seo.description,
  },
};

export const viewport: Viewport = {
  themeColor: "#0b0b0f",
  colorScheme: "dark",
};

/**
 * Runs before first paint. If the browser could only draw WebGL on the CPU (no GPU: old PCs,
 * virtual machines, hardware acceleration off, test servers like PageSpeed's), the 3D intro would
 * freeze the page, so <html> gets `no-3d` and the site shows the static hero instead.
 * `failIfMajorPerformanceCaveat` makes the browser refuse instead of falling back to the CPU.
 * Measured: ~15 ms with a GPU, ~2 ms without (CPU slowed 4x). Before paint, so the layout never jumps.
 */
const NO_GPU_CHECK = `try{var c=document.createElement("canvas"),o={failIfMajorPerformanceCaveat:true},g=c.getContext("webgl2",o)||c.getContext("webgl",o);if(g){var l=g.getExtension("WEBGL_lose_context");l&&l.loseContext()}else document.documentElement.classList.add("no-3d")}catch(e){document.documentElement.classList.add("no-3d")}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: the inline script below may add a class to <html> before React loads.
    <html lang="en" className={`${inter.variable} ${spaceGrotesk.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: NO_GPU_CHECK }} />
      </head>
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
