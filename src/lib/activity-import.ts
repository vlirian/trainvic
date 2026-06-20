import crypto from "node:crypto";

import FitParser from "fit-file-parser";
import { XMLParser } from "fast-xml-parser";

import type { ActivitySport, ImportedActivity, RoutePoint } from "@/lib/types";

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "",
  parseTagValue: true,
  trimValues: true,
});

function toArray<T>(value: T | T[] | undefined | null): T[] {
  if (value === undefined || value === null) {
    return [];
  }

  return Array.isArray(value) ? value : [value];
}

function safeNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

function safeDate(value: unknown): string | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString();
  }

  if (typeof value === "string" || typeof value === "number") {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
  }

  return null;
}

function normaliseSport(value: unknown): ActivitySport {
  const sport = String(value ?? "").toLowerCase();

  if (
    ["cycling", "biking", "ebiking", "e_biking", "road", "gravel", "mtb"].some(
      (entry) => sport.includes(entry),
    )
  ) {
    return "cycling";
  }

  if (
    ["running", "run", "trail_running", "walking"].some((entry) =>
      sport.includes(entry),
    )
  ) {
    return "running";
  }

  return "other";
}

function fallbackTitle(sport: ActivitySport, startedAt: string): string {
  const label =
    sport === "cycling" ? "Salida en bici" : sport === "running" ? "Carrera" : "Entreno";

  return `${label} · ${new Intl.DateTimeFormat("es-ES", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(startedAt))}`;
}

function calculateDistanceMeters(points: RoutePoint[]): number | null {
  if (points.length < 2) {
    return null;
  }

  let distance = 0;

  for (let index = 1; index < points.length; index += 1) {
    const previous = points[index - 1];
    const current = points[index];

    const earthRadius = 6_371_000;
    const lat1 = (previous.lat * Math.PI) / 180;
    const lat2 = (current.lat * Math.PI) / 180;
    const deltaLat = ((current.lat - previous.lat) * Math.PI) / 180;
    const deltaLon = ((current.lon - previous.lon) * Math.PI) / 180;

    const a =
      Math.sin(deltaLat / 2) ** 2 +
      Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLon / 2) ** 2;

    distance += earthRadius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  return distance;
}

function calculateElevationGain(points: RoutePoint[]): number | null {
  const elevations = points
    .map((point) => point.elevation)
    .filter((value): value is number => typeof value === "number");

  if (elevations.length < 2) {
    return null;
  }

  let gain = 0;

  for (let index = 1; index < elevations.length; index += 1) {
    const diff = elevations[index] - elevations[index - 1];

    if (diff > 0) {
      gain += diff;
    }
  }

  return gain;
}

function downsampleRoutePoints(points: RoutePoint[], maxPoints = 250): RoutePoint[] {
  if (points.length <= maxPoints) {
    return points;
  }

  const step = Math.ceil(points.length / maxPoints);
  const sampled: RoutePoint[] = [];

  for (let index = 0; index < points.length; index += step) {
    sampled.push(points[index]);
  }

  const lastPoint = points[points.length - 1];
  const previousPoint = sampled[sampled.length - 1];

  if (!previousPoint || previousPoint.lat !== lastPoint.lat || previousPoint.lon !== lastPoint.lon) {
    sampled.push(lastPoint);
  }

  return sampled;
}

function summariseRaw(data: Record<string, unknown>): string {
  return JSON.stringify(data, null, 2);
}

function findNestedNumber(value: unknown, keys: string[]): number | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const record = value as Record<string, unknown>;

  for (const key of keys) {
    const parsed = safeNumber(record[key]);
    if (parsed !== null) {
      return parsed;
    }
  }

  for (const nested of Object.values(record)) {
    const parsed = findNestedNumber(nested, keys);
    if (parsed !== null) {
      return parsed;
    }
  }

  return null;
}

function extractFitRoute(records: Record<string, unknown>[]): RoutePoint[] {
  const points = records
    .map((record) => {
      const lat = safeNumber(record.position_lat);
      const lon = safeNumber(record.position_long);

      if (lat === null || lon === null) {
        return null;
      }

      const routePoint: RoutePoint = {
        lat,
        lon,
        elevation: safeNumber(record.altitude),
        timestamp: safeDate(record.timestamp),
        speedMps: safeNumber(record.speed) ?? safeNumber(record.enhanced_speed),
        power: safeNumber(record.power),
        heartRate: safeNumber(record.heart_rate),
        cadence: safeNumber(record.cadence),
        temperatureC: safeNumber(record.temperature),
      };

      return routePoint;
    })
    .filter((point): point is RoutePoint => point !== null);

  return downsampleRoutePoints(points);
}

async function parseFitFile(filename: string, buffer: Buffer): Promise<ImportedActivity> {
  const fitParser = new FitParser({
    force: true,
    speedUnit: "m/s",
    lengthUnit: "m",
    elapsedRecordField: true,
    mode: "both",
  });

  const fitBuffer = Buffer.from(buffer) as Buffer<ArrayBuffer>;
  const parsed = (await fitParser.parseAsync(fitBuffer)) as unknown as Record<string, unknown>;
  const sessions = toArray(parsed.sessions as Record<string, unknown>[] | undefined);
  const records = toArray(parsed.records as Record<string, unknown>[] | undefined);
  const session = sessions[0] ?? {};
  const activity = (parsed.activity as Record<string, unknown> | undefined) ?? {};

  const startedAt =
    safeDate(session.start_time) ??
    safeDate(activity.timestamp) ??
    safeDate(records[0]?.timestamp) ??
    new Date().toISOString();

  const sport = normaliseSport(session.sport ?? activity.sport);
  const routePoints = extractFitRoute(records);
  const distanceMeters = safeNumber(session.total_distance) ?? calculateDistanceMeters(routePoints);
  const durationSeconds = safeNumber(session.total_timer_time);
  const elapsedSeconds = safeNumber(session.total_elapsed_time) ?? durationSeconds;
  const avgSpeedMps =
    safeNumber(session.avg_speed) ??
    (distanceMeters !== null && durationSeconds ? distanceMeters / durationSeconds : null);
  const maxSpeedMps = safeNumber(session.max_speed);

  return {
    sourceFilename: filename,
    sourceFormat: "fit",
    sourceHash: crypto.createHash("sha256").update(buffer).digest("hex"),
    title:
      String(session.sport_profile_name ?? "").trim() ||
      fallbackTitle(sport, startedAt),
    sport,
    subSport: String(session.sub_sport ?? "").trim() || null,
    startedAt,
    durationSeconds,
    elapsedSeconds,
    distanceMeters,
    elevationGainMeters:
      safeNumber(session.total_ascent) ?? calculateElevationGain(routePoints),
    avgHeartRate: safeNumber(session.avg_heart_rate),
    maxHeartRate: safeNumber(session.max_heart_rate),
    avgSpeedMps,
    maxSpeedMps,
    avgPower: safeNumber(session.avg_power),
    maxPower: safeNumber(session.max_power),
    calories: safeNumber(session.total_calories),
    routePoints,
    rawSummary: summariseRaw({
      session,
      recordCount: records.length,
      protocolVersion: parsed.protocolVersion,
      profileVersion: parsed.profileVersion,
    }),
  };
}

function extractGpxTrackPoints(document: Record<string, unknown>): RoutePoint[] {
  const gpx = (document.gpx ?? {}) as Record<string, unknown>;
  const tracks = toArray(gpx.trk as Record<string, unknown>[] | undefined);

  const points = tracks.flatMap((track) =>
    toArray(track.trkseg as Record<string, unknown>[] | undefined).flatMap((segment) =>
      toArray(segment.trkpt as Record<string, unknown>[] | undefined)
        .map((point) => {
          const lat = safeNumber(point.lat);
          const lon = safeNumber(point.lon);

          if (lat === null || lon === null) {
            return null;
          }

          const routePoint: RoutePoint = {
            lat,
            lon,
            elevation: safeNumber(point.ele),
            timestamp: safeDate(point.time),
          };

          return routePoint;
        })
        .filter((point): point is RoutePoint => point !== null),
    ),
  );

  return downsampleRoutePoints(points);
}

async function parseGpxFile(filename: string, buffer: Buffer): Promise<ImportedActivity> {
  const document = xmlParser.parse(buffer.toString("utf8")) as Record<string, unknown>;
  const gpx = (document.gpx ?? {}) as Record<string, unknown>;
  const routePoints = extractGpxTrackPoints(document);
  const tracks = toArray(gpx.trk as Record<string, unknown>[] | undefined);
  const firstTrack = tracks[0] ?? {};
  const startedAt =
    routePoints[0]?.timestamp ??
    safeDate((gpx.metadata as Record<string, unknown> | undefined)?.time) ??
    new Date().toISOString();
  const sport = normaliseSport((firstTrack.type as string | undefined) ?? filename);
  const durationSeconds =
    routePoints[0]?.timestamp && routePoints[routePoints.length - 1]?.timestamp
      ? (new Date(routePoints[routePoints.length - 1].timestamp as string).getTime() -
          new Date(routePoints[0].timestamp as string).getTime()) /
        1000
      : null;
  const distanceMeters = calculateDistanceMeters(routePoints);

  return {
    sourceFilename: filename,
    sourceFormat: "gpx",
    sourceHash: crypto.createHash("sha256").update(buffer).digest("hex"),
    title:
      String(firstTrack.name ?? "").trim() || fallbackTitle(sport, startedAt),
    sport,
    subSport: String(firstTrack.type ?? "").trim() || null,
    startedAt,
    durationSeconds,
    elapsedSeconds: durationSeconds,
    distanceMeters,
    elevationGainMeters: calculateElevationGain(routePoints),
    avgHeartRate: null,
    maxHeartRate: null,
    avgSpeedMps:
      distanceMeters !== null && durationSeconds ? distanceMeters / durationSeconds : null,
    maxSpeedMps: null,
    avgPower: null,
    maxPower: null,
    calories: null,
    routePoints,
    rawSummary: summariseRaw({
      trackCount: tracks.length,
      pointCount: routePoints.length,
      creator: gpx.creator,
    }),
  };
}

function extractTcxTrackPoints(trackpoints: Record<string, unknown>[]): RoutePoint[] {
  const points = trackpoints
    .map((point) => {
      const position = (point.Position ?? {}) as Record<string, unknown>;
      const lat = safeNumber(position.LatitudeDegrees);
      const lon = safeNumber(position.LongitudeDegrees);

      if (lat === null || lon === null) {
        return null;
      }

      const routePoint: RoutePoint = {
        lat,
        lon,
        elevation: safeNumber(point.AltitudeMeters),
        timestamp: safeDate(point.Time),
        speedMps: findNestedNumber(point.Extensions, ["Speed"]),
        power: findNestedNumber(point.Extensions, ["Watts"]),
        heartRate: safeNumber(((point.HeartRateBpm ?? {}) as Record<string, unknown>).Value),
        cadence:
          safeNumber(point.Cadence) ??
          findNestedNumber(point.Extensions, ["RunCadence", "Cadence"]),
        temperatureC: findNestedNumber(point.Extensions, ["Temperature", "Temp"]),
      };

      return routePoint;
    })
    .filter((point): point is RoutePoint => point !== null);

  return downsampleRoutePoints(points);
}

async function parseTcxFile(filename: string, buffer: Buffer): Promise<ImportedActivity> {
  const document = xmlParser.parse(buffer.toString("utf8")) as Record<string, unknown>;
  const database = (document.TrainingCenterDatabase ?? {}) as Record<string, unknown>;
  const activitiesContainer = (database.Activities ?? {}) as Record<string, unknown>;
  const activity = toArray(activitiesContainer.Activity as Record<string, unknown>[] | undefined)[0] ?? {};
  const laps = toArray(activity.Lap as Record<string, unknown>[] | undefined);
  const trackpoints = laps.flatMap((lap) =>
    toArray(lap.Track as Record<string, unknown>[] | undefined).flatMap((track) =>
      toArray(track.Trackpoint as Record<string, unknown>[] | undefined),
    ),
  );
  const routePoints = extractTcxTrackPoints(trackpoints);
  const totalDuration = laps.reduce((sum, lap) => sum + (safeNumber(lap.TotalTimeSeconds) ?? 0), 0);
  const totalDistance = laps.reduce((sum, lap) => sum + (safeNumber(lap.DistanceMeters) ?? 0), 0);
  const totalCalories = laps.reduce((sum, lap) => sum + (safeNumber(lap.Calories) ?? 0), 0);
  const heartRates = trackpoints
    .map((point) =>
      safeNumber(((point.HeartRateBpm ?? {}) as Record<string, unknown>).Value),
    )
    .filter((value): value is number => value !== null);
  const startedAt =
    safeDate(activity.Id) ?? routePoints[0]?.timestamp ?? new Date().toISOString();
  const sport = normaliseSport(activity.Sport);

  return {
    sourceFilename: filename,
    sourceFormat: "tcx",
    sourceHash: crypto.createHash("sha256").update(buffer).digest("hex"),
    title:
      String(activity.Notes ?? "").trim() || fallbackTitle(sport, startedAt),
    sport,
    subSport: String(activity.Sport ?? "").trim() || null,
    startedAt,
    durationSeconds: totalDuration || null,
    elapsedSeconds: totalDuration || null,
    distanceMeters: totalDistance || calculateDistanceMeters(routePoints),
    elevationGainMeters: calculateElevationGain(routePoints),
    avgHeartRate:
      heartRates.length > 0
        ? heartRates.reduce((sum, value) => sum + value, 0) / heartRates.length
        : null,
    maxHeartRate: heartRates.length > 0 ? Math.max(...heartRates) : null,
    avgSpeedMps:
      totalDistance && totalDuration ? totalDistance / totalDuration : null,
    maxSpeedMps:
      laps
        .map((lap) => safeNumber(lap.MaximumSpeed))
        .filter((value): value is number => value !== null)
        .sort((left, right) => right - left)[0] ?? null,
    avgPower: null,
    maxPower: null,
    calories: totalCalories || null,
    routePoints,
    rawSummary: summariseRaw({
      lapCount: laps.length,
      pointCount: trackpoints.length,
      sport: activity.Sport,
    }),
  };
}

export async function importActivityFromFile(
  filename: string,
  buffer: Buffer,
): Promise<ImportedActivity> {
  const extension = filename.split(".").pop()?.toLowerCase();

  if (extension === "fit") {
    return parseFitFile(filename, buffer);
  }

  if (extension === "gpx") {
    return parseGpxFile(filename, buffer);
  }

  if (extension === "tcx") {
    return parseTcxFile(filename, buffer);
  }

  throw new Error(`Formato no soportado: ${extension ?? "desconocido"}`);
}
