import { ImageResponse } from "next/og";

export const alt = "EventPlanner — plan smarter, host better, and grow bigger";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div style={{
      width: "100%", height: "100%", display: "flex", padding: "60px 68px",
      background: "linear-gradient(135deg, #19153b 0%, #2d1b69 65%, #5b21b6 100%)",
      color: "white", fontFamily: "sans-serif",
    }}>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 630 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{
            display: "flex", alignItems: "center", justifyContent: "center", width: 62, height: 62,
            borderRadius: 16, background: "linear-gradient(45deg, #6d28d9, #7c3aed, #6366f1)",
          }}>
            <svg width="37" height="37" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="4" width="18" height="18" rx="2" />
              <path d="M16 2v4M8 2v4M3 10h18M9 16l2 2 4-4" />
            </svg>
          </div>
          <div style={{ display: "flex", fontSize: 33, fontWeight: 800, letterSpacing: "-1px" }}>
            Event<span style={{ color: "#c4b5fd" }}>Planner</span>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 62, fontWeight: 800, lineHeight: 1.12, letterSpacing: "-2px" }}>
            <span>Plan smarter.</span>
            <span>Host better.</span>
            <span style={{ color: "#c4b5fd" }}>Grow bigger.</span>
          </div>
          <p style={{ margin: "25px 0 0", color: "#ddd6fe", fontSize: 24, lineHeight: 1.4 }}>
            Everything you need to bring great events to life.
          </p>
        </div>
        <div style={{ color: "#ddd6fe", fontSize: 16, fontWeight: 700, letterSpacing: "3px" }}>
          PLAN  ·  MANAGE  ·  ANALYZE
        </div>
      </div>
      <div style={{
        display: "flex", flexDirection: "column", width: 370, height: 410, margin: "50px 0 0 50px",
        padding: 28, borderRadius: 24, background: "#ffffff", color: "#0f172a",
      }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
          <span style={{ fontSize: 24, fontWeight: 800 }}>Your events</span>
          <span style={{ display: "flex", padding: "8px 12px", borderRadius: 10, background: "#ede9fe", color: "#6d28d9", fontSize: 15, fontWeight: 700 }}>OVERVIEW</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {["Create events", "Manage attendees", "Analyze results"].map((label, index) => (
            <div key={label} style={{ display: "flex", alignItems: "center", gap: 14, padding: "17px 14px", border: "1px solid #e2e8f0", borderRadius: 14 }}>
              <div style={{
                display: "flex", width: 38, height: 38, alignItems: "center", justifyContent: "center",
                borderRadius: 10, background: "#ede9fe", color: "#6d28d9", fontWeight: 800, fontSize: 18,
              }}>{index + 1}</div>
              <span style={{ fontSize: 18, fontWeight: 700 }}>{label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>,
    size,
  );
}
