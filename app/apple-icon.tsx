import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#2f5d50",
          borderRadius: 40,
        }}
      >
        <div style={{ display: "flex", width: 120, height: 90, position: "relative" }}>
          <div
            style={{
              position: "absolute",
              left: 8,
              top: 10,
              width: 70,
              height: 70,
              borderRadius: 999,
              border: "10px solid #fffdf9",
            }}
          />
          <div
            style={{
              position: "absolute",
              left: 42,
              top: 10,
              width: 70,
              height: 70,
              borderRadius: 999,
              border: "10px solid #fffdf9",
            }}
          />
        </div>
      </div>
    ),
    { ...size },
  );
}
