import { ImageResponse } from "next/og";

export const alt = "Jeopardy Host: run trivia night from your phone";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Colours are the app's ink and gold tokens from globals.css; next/og cannot read CSS variables.
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 80,
          background: "#0B1036",
          color: "#FFFFFF",
          fontSize: 84,
          fontWeight: 800,
          lineHeight: 1.05,
          textTransform: "uppercase",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20, fontSize: 36, marginBottom: 40 }}>
          <div style={{ width: 48, height: 48, background: "#FFDB58" }} />
          <div style={{ display: "flex" }}>
            Jeopardy&nbsp;<span style={{ color: "#FFDB58" }}>Host</span>
          </div>
        </div>
        <div style={{ display: "flex" }}>Run trivia night</div>
        <div style={{ display: "flex" }}>
          from your&nbsp;<span style={{ color: "#FFDB58" }}>phone</span>
        </div>
      </div>
    ),
    size,
  );
}
