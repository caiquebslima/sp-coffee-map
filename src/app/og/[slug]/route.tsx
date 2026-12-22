// The picture in a shared café link's preview.
import { ImageResponse } from "next/og";
import { getMapData } from "@/lib/places";

export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const place = (await getMapData()).places.find((p) => p.slug === slug);
  if (!place) return new Response(null, { status: 404 });
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 80,
        background: "#f7f1e8",
        color: "#2a1b12",
      }}
    >
      <div
        style={{ display: "flex", alignItems: "center", gap: 24, fontSize: 40, color: "#9a471d" }}
      >
        <svg
          width="72"
          height="72"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#9a471d"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10h1.5a2.5 2.5 0 0 1 0 5H17M8 3v3M12 3v3" />
        </svg>
        Bora um Café?
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <div style={{ display: "flex", fontSize: 84, lineHeight: 1.1 }}>{place.brand}</div>
        {place.unit && (
          <div style={{ display: "flex", fontSize: 44, color: "#9a471d" }}>{place.unit}</div>
        )}
      </div>
      <div style={{ display: "flex", fontSize: 34, color: "#6b5444" }}>{place.address}</div>
    </div>,
    // Without this the picture would be cached for a year, even after an address is corrected.
    { width: 1200, height: 630, headers: { "cache-control": "public, max-age=86400" } },
  );
}
