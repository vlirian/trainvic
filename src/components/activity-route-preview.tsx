"use client";

import { useState } from "react";

import styles from "@/app/page.module.css";
import { RouteSparkline } from "@/components/route-sparkline";
import type { RoutePoint } from "@/lib/types";

type ActivityRoutePreviewProps = {
  points: RoutePoint[];
  title: string;
};

const GOOGLE_MAPS_API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? "";
const MAX_POINTS_FOR_STATIC_PATH = 90;

function compactPoints(points: RoutePoint[]): RoutePoint[] {
  if (points.length <= MAX_POINTS_FOR_STATIC_PATH) {
    return points;
  }

  const step = Math.ceil(points.length / MAX_POINTS_FOR_STATIC_PATH);
  const compacted = points.filter((_, index) => index % step === 0);
  const last = points[points.length - 1];

  if (compacted[compacted.length - 1] !== last) {
    compacted.push(last);
  }

  return compacted;
}

function encodeSigned(value: number): string {
  let num = value < 0 ? ~(value << 1) : value << 1;
  let encoded = "";

  while (num >= 0x20) {
    encoded += String.fromCharCode((0x20 | (num & 0x1f)) + 63);
    num >>= 5;
  }

  encoded += String.fromCharCode(num + 63);
  return encoded;
}

function encodePolyline(points: Array<{ lat: number; lon: number }>): string {
  let lastLat = 0;
  let lastLon = 0;
  let result = "";

  for (const point of points) {
    const lat = Math.round(point.lat * 1e5);
    const lon = Math.round(point.lon * 1e5);
    result += encodeSigned(lat - lastLat);
    result += encodeSigned(lon - lastLon);
    lastLat = lat;
    lastLon = lon;
  }

  return result;
}

function buildStaticMapUrl(points: RoutePoint[]): string | null {
  if (!GOOGLE_MAPS_API_KEY || points.length < 2) {
    return null;
  }

  const validPoints = points.filter(
    (point) => Number.isFinite(point.lat) && Number.isFinite(point.lon),
  );

  if (validPoints.length < 2) {
    return null;
  }

  const compacted = compactPoints(validPoints);
  const start = compacted[0];
  const end = compacted[compacted.length - 1];
  const encodedPath = encodePolyline(
    compacted.map((point) => ({ lat: point.lat, lon: point.lon })),
  );

  const params = new URLSearchParams();
  params.set("size", "640x320");
  params.set("scale", "2");
  params.set("maptype", "roadmap");
  params.set("path", `weight:5|color:0xff7a18ff|enc:${encodedPath}`);
  params.set("markers", `size:mid|color:0x0f766eff|${start.lat},${start.lon}`);
  params.set("markers", `size:mid|color:0xf97316ff|${end.lat},${end.lon}`);
  params.set("key", GOOGLE_MAPS_API_KEY);

  return `https://maps.googleapis.com/maps/api/staticmap?${params.toString()}`;
}

export function ActivityRoutePreview({ points, title }: ActivityRoutePreviewProps) {
  const [loadError, setLoadError] = useState(false);
  const mapUrl = buildStaticMapUrl(points);

  if (!mapUrl || loadError) {
    return <RouteSparkline points={points} />;
  }

  return (
    <div className={styles.routeMapCard}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={mapUrl}
        alt={`Mapa del recorrido: ${title}`}
        className={styles.routeMapImage}
        loading="lazy"
        decoding="async"
        onError={() => {
          setLoadError(true);
        }}
      />
      <div className={styles.routeMapShade} />
    </div>
  );
}
