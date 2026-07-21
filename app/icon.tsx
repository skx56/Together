import { ImageResponse } from "next/og";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default function Icon() {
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
          borderRadius: 8,
        }}
      >
        <div
          style={{
            display: "flex",
            width: 22,
            height: 16,
            position: "relative",
          }}
        >
          <div
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: 14,
              height: 14,
              borderRadius: 999,
              border: "2.5px solid #fffdf9",
            }}
          />
          <div
            style={{
              position: "absolute",
              left: 8,
              top: 0,
              width: 14,
              height: 14,
              borderRadius: 999,
              border: "2.5px solid #fffdf9",
            }}
          />
        </div>
      </div>
    ),
    { ...size },
  );
}
