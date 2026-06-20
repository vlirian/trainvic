import type { RoutePoint } from "@/lib/types";

type RouteSparklineProps = {
  points: RoutePoint[];
  height?: number;
};

function buildPath(points: RoutePoint[], width: number, height: number): string {
  if (points.length < 2) {
    return "";
  }

  const latitudes = points.map((point) => point.lat);
  const longitudes = points.map((point) => point.lon);
  const minLat = Math.min(...latitudes);
  const maxLat = Math.max(...latitudes);
  const minLon = Math.min(...longitudes);
  const maxLon = Math.max(...longitudes);
  const latRange = maxLat - minLat || 1;
  const lonRange = maxLon - minLon || 1;
  const padding = 10;
  const drawableWidth = width - padding * 2;
  const drawableHeight = height - padding * 2;

  return points
    .map((point, index) => {
      const x = padding + ((point.lon - minLon) / lonRange) * drawableWidth;
      const y = padding + (1 - (point.lat - minLat) / latRange) * drawableHeight;
      return `${index === 0 ? "M" : "L"} ${x.toFixed(2)} ${y.toFixed(2)}`;
    })
    .join(" ");
}

export function RouteSparkline({ points, height = 160 }: RouteSparklineProps) {
  const width = 320;
  const path = buildPath(points, width, height);

  if (!path) {
    return <div className="routePlaceholder">Ruta no disponible</div>;
  }

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label="Vista previa de la ruta"
      className="routeSvg"
    >
      <defs>
        <linearGradient id="routeGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0f766e" />
          <stop offset="100%" stopColor="#f97316" />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width={width} height={height} rx="24" fill="rgba(255,255,255,0.03)" />
      <path d={path} fill="none" stroke="url(#routeGradient)" strokeWidth="4" strokeLinecap="round" />
      <circle cx="18" cy={height - 18} r="6" fill="#0f766e" />
      <circle cx={width - 18} cy="18" r="6" fill="#f97316" />
    </svg>
  );
}
