import { ImageResponse } from "next/og";
import { profile } from "@/data/profile";

export const alt = `${profile.name}, ${profile.role} at ${profile.company}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Social preview card, generated at build time. */
export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "80px",
          background: "radial-gradient(circle at 85% 0%, #2a3312 0%, #0b0b0f 55%)",
          color: "#ededf0",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", maxWidth: 720 }}>
          <div style={{ fontSize: 26, letterSpacing: 6, color: "#9a9aa5", textTransform: "uppercase" }}>
            {`${profile.role} · ${profile.company}`}
          </div>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 96, fontWeight: 700, marginTop: 24, lineHeight: 1.05 }}>
            <span>{profile.name.split(" ")[0]}</span>
            <span style={{ display: "flex" }}>
              {profile.name.split(" ").slice(1).join(" ")}
              <span style={{ color: "#c8ff3c" }}>.</span>
            </span>
          </div>
          <div style={{ fontSize: 34, color: "#9a9aa5", marginTop: 32, lineHeight: 1.35 }}>{profile.tagline}</div>
        </div>
        {/* Simple version of the site's toon character face */}
        <div
          style={{
            display: "flex",
            width: 260,
            height: 260,
            borderRadius: 130,
            background: "#d9a07a",
            position: "relative",
            justifyContent: "center",
          }}
        >
          <div style={{ position: "absolute", top: 0, width: 260, height: 110, borderRadius: "130px 130px 40px 40px", background: "#1d1b24" }} />
          <div style={{ position: "absolute", top: 120, left: 62, width: 46, height: 54, borderRadius: 27, background: "#fff", display: "flex", justifyContent: "center", alignItems: "center" }}>
            <div style={{ width: 24, height: 26, borderRadius: 13, background: "#14141c" }} />
          </div>
          <div style={{ position: "absolute", top: 120, right: 62, width: 46, height: 54, borderRadius: 27, background: "#fff", display: "flex", justifyContent: "center", alignItems: "center" }}>
            <div style={{ width: 24, height: 26, borderRadius: 13, background: "#14141c" }} />
          </div>
          <div style={{ position: "absolute", top: 192, width: 56, height: 28, borderBottom: "8px solid #14141c", borderRadius: "0 0 28px 28px" }} />
          <div style={{ position: "absolute", bottom: -22, width: 200, height: 26, borderRadius: 13, background: "#c8ff3c" }} />
        </div>
      </div>
    ),
    size,
  );
}
