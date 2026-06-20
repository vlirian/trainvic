"use client";

import { useEffect, useId, useState } from "react";

import styles from "./elevation-profile.module.css";
import type { RoutePoint } from "@/lib/types";

type ElevationProfileProps = {
  routePoints: RoutePoint[];
  title: string;
  startIndex?: number | null;
  endIndex?: number | null;
  emptyLabel?: string;
  compact?: boolean;
};

function toRadians(value: number): number {
  return (value * Math.PI) / 180;
}

function haversineMeters(
  from: { lat: number; lon: number },
  to: { lat: number; lon: number },
): number {
  const radius = 6_371_000;
  const lat1 = toRadians(from.lat);
  const lat2 = toRadians(to.lat);
  const deltaLat = toRadians(to.lat - from.lat);
  const deltaLon = toRadians(to.lon - from.lon);
  const a =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLon / 2) ** 2;
  return radius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function formatMeters(value: number): string {
  return `${Math.round(value)} m`;
}

function formatDistanceMeters(value: number): string {
  return `${(value / 1000).toFixed(2)} km`;
}

function getRange(
  pointsLength: number,
  startIndex?: number | null,
  endIndex?: number | null,
): { start: number; end: number } | null {
  if (pointsLength < 2) {
    return null;
  }

  if (typeof startIndex === "number" && typeof endIndex === "number") {
    const start = Math.max(0, Math.min(startIndex, pointsLength - 1));
    const end = Math.max(0, Math.min(endIndex, pointsLength - 1));
    if (end <= start) {
      return null;
    }
    return { start, end };
  }

  return { start: 0, end: pointsLength - 1 };
}

function downsample<T>(values: T[], maxPoints = 240): T[] {
  if (values.length <= maxPoints) {
    return values;
  }

  const step = (values.length - 1) / (maxPoints - 1);
  return Array.from({ length: maxPoints }, (_, index) => {
    const sourceIndex = Math.round(index * step);
    return values[sourceIndex];
  });
}

export function ElevationProfile({
  routePoints,
  title,
  startIndex,
  endIndex,
  emptyLabel = "No hay datos de altimetría para mostrar.",
  compact = false,
}: ElevationProfileProps) {
  const [animate, setAnimate] = useState(false);
  const gradientId = useId().replace(/:/g, "");
  const range = getRange(routePoints.length, startIndex, endIndex);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      setAnimate(true);
    });
    return () => cancelAnimationFrame(id);
  }, [title, startIndex, endIndex, routePoints.length]);

  if (!range) {
    return <p className={styles.empty}>{emptyLabel}</p>;
  }

  const points = routePoints.slice(range.start, range.end + 1);

  if (points.length < 2) {
    return <p className={styles.empty}>{emptyLabel}</p>;
  }

  const knownElevations = points
    .map((point) => point.elevation)
    .filter((value): value is number => typeof value === "number" && Number.isFinite(value));

  if (knownElevations.length < 2) {
    return <p className={styles.empty}>Este entreno no tiene elevación suficiente en los puntos GPS.</p>;
  }

  const firstKnown = knownElevations[0];
  const normalizedElevations = points.map((point) =>
    typeof point.elevation === "number" && Number.isFinite(point.elevation)
      ? point.elevation
      : firstKnown,
  );

  const cumulativeDistances: number[] = [0];
  for (let index = 1; index < points.length; index += 1) {
    cumulativeDistances.push(
      cumulativeDistances[index - 1] +
        haversineMeters(
          { lat: points[index - 1].lat, lon: points[index - 1].lon },
          { lat: points[index].lat, lon: points[index].lon },
        ),
    );
  }

  const totalDistanceMeters = cumulativeDistances[cumulativeDistances.length - 1] ?? 0;
  let elevationGain = 0;
  for (let index = 1; index < normalizedElevations.length; index += 1) {
    const delta = normalizedElevations[index] - normalizedElevations[index - 1];
    if (delta > 0) {
      elevationGain += delta;
    }
  }

  const chartData = downsample(
    normalizedElevations.map((elevation, index) => ({
      elevation,
      distance: cumulativeDistances[index] ?? 0,
    })),
  );

  const minElevation = Math.min(...chartData.map((item) => item.elevation));
  const maxElevation = Math.max(...chartData.map((item) => item.elevation));
  const elevationRange = Math.max(maxElevation - minElevation, 1);

  const width = 1000;
  const height = 180;
  const padding = { top: 16, right: 14, bottom: 24, left: 38 };
  const innerWidth = width - padding.left - padding.right;
  const innerHeight = height - padding.top - padding.bottom;

  const linePath = chartData
    .map((item, index) => {
      const x =
        padding.left +
        ((totalDistanceMeters === 0 ? index / Math.max(chartData.length - 1, 1) : item.distance / totalDistanceMeters) *
          innerWidth);
      const y =
        padding.top + (1 - (item.elevation - minElevation) / elevationRange) * innerHeight;
      return `${index === 0 ? "M" : "L"} ${x.toFixed(2)} ${y.toFixed(2)}`;
    })
    .join(" ");

  const firstPointX = padding.left;
  const lastPointX = padding.left + innerWidth;
  const areaPath = `${linePath} L ${lastPointX.toFixed(2)} ${(padding.top + innerHeight).toFixed(2)} L ${firstPointX.toFixed(2)} ${(padding.top + innerHeight).toFixed(2)} Z`;

  return (
    <div className={`${styles.card} ${compact ? styles.compact : ""}`}>
      <div className={styles.head}>
        <strong className={styles.title}>{title}</strong>
        <div className={styles.meta}>
          <span className={styles.chip}>Distancia: {formatDistanceMeters(totalDistanceMeters)}</span>
          <span className={styles.chip}>Desnivel+: {formatMeters(elevationGain)}</span>
          <span className={styles.chip}>
            Altitud: {formatMeters(minElevation)} → {formatMeters(maxElevation)}
          </span>
        </div>
      </div>
      <div className={styles.chartWrap}>
        <svg viewBox={`0 0 ${width} ${height}`} className={styles.chart} role="img" aria-label={title}>
          <defs>
            <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="rgba(34, 211, 238, 0.40)" />
              <stop offset="100%" stopColor="rgba(34, 211, 238, 0.05)" />
            </linearGradient>
          </defs>
          <line
            x1={padding.left}
            y1={padding.top}
            x2={padding.left}
            y2={padding.top + innerHeight}
            className={styles.gridLine}
          />
          <line
            x1={padding.left}
            y1={padding.top + innerHeight}
            x2={padding.left + innerWidth}
            y2={padding.top + innerHeight}
            className={styles.gridLine}
          />
          <path
            d={areaPath}
            className={`${styles.area} ${animate ? styles.areaReveal : ""}`}
            fill={`url(#${gradientId})`}
          />
          <path
            d={linePath}
            className={`${styles.line} ${animate ? styles.lineReveal : ""}`}
            pathLength={1}
          />
          <text x={padding.left} y={height - 6} className={styles.axisLabel}>
            0 km
          </text>
          <text x={padding.left + innerWidth - 70} y={height - 6} className={styles.axisLabel}>
            {formatDistanceMeters(totalDistanceMeters)}
          </text>
          <text x={6} y={padding.top + 6} className={styles.axisLabel}>
            {formatMeters(maxElevation)}
          </text>
          <text x={6} y={padding.top + innerHeight} className={styles.axisLabel}>
            {formatMeters(minElevation)}
          </text>
        </svg>
      </div>
    </div>
  );
}
