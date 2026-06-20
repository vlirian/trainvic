import crypto from "node:crypto";

import {
  getActivityById,
  getStravaSegmentSummariesForActivity,
  getLatestStravaStartedAt,
  getStravaConnection,
  saveStravaSegmentsForActivity,
  saveImportedActivity,
  saveStravaConnection,
  updateActivityStreamData,
  updateStravaLastSyncedAt,
  updateStravaTokens,
} from "@/lib/db";
import type {
  ActivitySport,
  ImportedActivity,
  RoutePoint,
  StravaConnection,
  SegmentSummary,
  StravaStatus,
} from "@/lib/types";

type StravaTokenResponse = {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  athlete?: {
    id: number;
    username?: string | null;
    firstname?: string | null;
    lastname?: string | null;
  };
};

type StravaSummaryActivity = {
  id: number;
  name: string;
  distance: number;
  moving_time: number;
  elapsed_time: number;
  total_elevation_gain: number;
  type?: string | null;
  sport_type?: string | null;
  start_date: string;
  average_speed?: number | null;
  max_speed?: number | null;
  average_watts?: number | null;
  max_watts?: number | null;
  average_heartrate?: number | null;
  max_heartrate?: number | null;
  map?: {
    summary_polyline?: string | null;
  } | null;
};

type StravaSegmentEffort = {
  id: number;
  name: string;
  elapsed_time?: number | null;
  moving_time?: number | null;
  start_date?: string | null;
  start_date_local?: string | null;
  kom_rank?: number | null;
  pr_rank?: number | null;
  segment?: {
    id: number;
    name?: string | null;
    distance?: number | null;
    average_grade?: number | null;
    maximum_grade?: number | null;
    elevation_high?: number | null;
    elevation_low?: number | null;
  } | null;
};

type StravaDetailedActivity = {
  id: number;
  segment_efforts?: StravaSegmentEffort[] | null;
};

type StravaStream<T> = {
  data?: T[] | null;
};

type StravaActivityStreamsResponse = {
  latlng?: StravaStream<[number, number]>;
  altitude?: StravaStream<number>;
  velocity_smooth?: StravaStream<number>;
  heartrate?: StravaStream<number>;
  cadence?: StravaStream<number>;
  watts?: StravaStream<number>;
  temp?: StravaStream<number>;
  time?: StravaStream<number>;
};

type StravaSegmentDetail = {
  id: number;
  name?: string | null;
  distance?: number | null;
  average_grade?: number | null;
  maximum_grade?: number | null;
  elevation_high?: number | null;
  elevation_low?: number | null;
  start_latlng?: [number, number] | null;
  end_latlng?: [number, number] | null;
  xoms?: {
    kom?: {
      athlete_name?: string | null;
      elapsed_time?: number | null;
    } | null;
  } | null;
};

type StravaSegmentLeaderboardResponse = {
  entries?: Array<{
    elapsed_time?: number | null;
    athlete_name?: string | null;
  }>;
};

type StravaSegmentAllEffort = {
  id?: number | null;
  elapsed_time?: number | null;
  start_date?: string | null;
  start_date_local?: string | null;
  athlete_name?: string | null;
  athlete?: {
    id?: number | null;
    firstname?: string | null;
    lastname?: string | null;
    username?: string | null;
  } | null;
};

const INITIAL_SYNC_LOOKBACK_DAYS = 180;

function getAppUrl(): string {
  return process.env.APP_URL?.trim() || "http://localhost:3000";
}

export function getStravaConfig() {
  const clientId = process.env.STRAVA_CLIENT_ID?.trim() ?? "";
  const clientSecret = process.env.STRAVA_CLIENT_SECRET?.trim() ?? "";
  const redirectUri =
    process.env.STRAVA_REDIRECT_URI?.trim() || `${getAppUrl()}/api/strava/callback`;

  return {
    clientId,
    clientSecret,
    redirectUri,
    configured: clientId.length > 0 && clientSecret.length > 0,
  };
}

export function getStravaStatus(): StravaStatus {
  const config = getStravaConfig();
  const connection = getStravaConnection();

  return {
    configured: config.configured,
    connected: connection !== null,
    athleteName: connection?.athleteName ?? null,
    lastSyncedAt: connection?.lastSyncedAt ?? null,
    scope: connection?.scope ?? null,
    redirectUri: config.redirectUri,
  };
}

function ensureStravaConfigured(): ReturnType<typeof getStravaConfig> {
  const config = getStravaConfig();

  if (!config.configured) {
    throw new Error(
      "Faltan STRAVA_CLIENT_ID o STRAVA_CLIENT_SECRET en el entorno. Revisa .env.local.",
    );
  }

  return config;
}

export function createStravaState(): string {
  return crypto.randomBytes(24).toString("hex");
}

export function buildStravaAuthorizeUrl(state: string): string {
  const config = ensureStravaConfigured();
  const url = new URL("https://www.strava.com/oauth/authorize");

  url.searchParams.set("client_id", config.clientId);
  url.searchParams.set("redirect_uri", config.redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("approval_prompt", "auto");
  url.searchParams.set("scope", "read,activity:read_all");
  url.searchParams.set("state", state);

  return url.toString();
}

function getAthleteName(athlete: StravaTokenResponse["athlete"]): string {
  const fullName = [athlete?.firstname, athlete?.lastname].filter(Boolean).join(" ").trim();
  return fullName || athlete?.username || `Athlete ${athlete?.id ?? ""}`.trim();
}

async function stravaTokenRequest(
  params: Record<string, string>,
): Promise<StravaTokenResponse> {
  const response = await fetch("https://www.strava.com/oauth/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams(params),
    cache: "no-store",
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Strava devolvio un error al autenticar: ${text}`);
  }

  return (await response.json()) as StravaTokenResponse;
}

export async function exchangeStravaCode(code: string, acceptedScope: string): Promise<void> {
  const config = ensureStravaConfigured();
  const scopes = acceptedScope.split(",").map((value) => value.trim());

  if (!scopes.includes("activity:read_all")) {
    throw new Error("La app necesita el permiso activity:read_all para sincronizar tus entrenos.");
  }

  const payload = await stravaTokenRequest({
    client_id: config.clientId,
    client_secret: config.clientSecret,
    code,
    grant_type: "authorization_code",
  });

  if (!payload.athlete?.id) {
    throw new Error("Strava no devolvio la informacion del atleta.");
  }

  saveStravaConnection({
    athleteId: payload.athlete.id,
    athleteName: getAthleteName(payload.athlete),
    scope: acceptedScope,
    accessToken: payload.access_token,
    refreshToken: payload.refresh_token,
    expiresAt: payload.expires_at,
    lastSyncedAt: null,
  });
}

async function ensureValidStravaConnection(): Promise<StravaConnection> {
  const connection = getStravaConnection();

  if (!connection) {
    throw new Error("No hay ninguna cuenta de Strava conectada.");
  }

  if (!connection.scope.split(",").includes("activity:read_all")) {
    throw new Error("Tu conexion de Strava no tiene activity:read_all. Reconecta la cuenta.");
  }

  const now = Math.floor(Date.now() / 1000);

  if (connection.expiresAt > now + 3600) {
    return connection;
  }

  const config = ensureStravaConfigured();
  const refreshed = await stravaTokenRequest({
    client_id: config.clientId,
    client_secret: config.clientSecret,
    grant_type: "refresh_token",
    refresh_token: connection.refreshToken,
  });

  updateStravaTokens({
    athleteId: connection.athleteId,
    accessToken: refreshed.access_token,
    refreshToken: refreshed.refresh_token,
    expiresAt: refreshed.expires_at,
  });

  const updatedConnection = getStravaConnection();

  if (!updatedConnection) {
    throw new Error("No se pudo actualizar la sesion de Strava.");
  }

  return updatedConnection;
}

async function fetchStravaActivities(
  accessToken: string,
  afterEpoch?: number,
): Promise<StravaSummaryActivity[]> {
  const activities: StravaSummaryActivity[] = [];

  for (let page = 1; page <= 50; page += 1) {
    const url = new URL("https://www.strava.com/api/v3/athlete/activities");
    url.searchParams.set("page", String(page));
    url.searchParams.set("per_page", "100");

    if (afterEpoch) {
      url.searchParams.set("after", String(afterEpoch));
    }

    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      cache: "no-store",
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`No se pudieron descargar actividades desde Strava: ${text}`);
    }

    const pageActivities = (await response.json()) as StravaSummaryActivity[];

    if (pageActivities.length === 0) {
      break;
    }

    activities.push(...pageActivities);

    if (pageActivities.length < 100) {
      break;
    }
  }

  return activities;
}

function decodePolyline(polyline: string): RoutePoint[] {
  const coordinates: RoutePoint[] = [];
  let index = 0;
  let lat = 0;
  let lon = 0;

  while (index < polyline.length) {
    let result = 0;
    let shift = 0;
    let byte = 0;

    do {
      byte = polyline.charCodeAt(index) - 63;
      index += 1;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);

    const deltaLat = result & 1 ? ~(result >> 1) : result >> 1;
    lat += deltaLat;

    result = 0;
    shift = 0;

    do {
      byte = polyline.charCodeAt(index) - 63;
      index += 1;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);

    const deltaLon = result & 1 ? ~(result >> 1) : result >> 1;
    lon += deltaLon;

    coordinates.push({
      lat: lat / 1e5,
      lon: lon / 1e5,
    });
  }

  return coordinates;
}

function downsampleRoutePoints(points: RoutePoint[], maxPoints = 700): RoutePoint[] {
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

function average(values: Array<number | null>): number | null {
  const valid = values.filter((value): value is number => typeof value === "number" && Number.isFinite(value));
  if (valid.length === 0) {
    return null;
  }

  return valid.reduce((sum, value) => sum + value, 0) / valid.length;
}

function maximum(values: Array<number | null>): number | null {
  const valid = values.filter((value): value is number => typeof value === "number" && Number.isFinite(value));
  if (valid.length === 0) {
    return null;
  }

  return Math.max(...valid);
}

function computeElevationGain(points: RoutePoint[]): number | null {
  const elevations = points
    .map((point) => point.elevation)
    .filter((value): value is number => typeof value === "number" && Number.isFinite(value));

  if (elevations.length < 2) {
    return null;
  }

  let gain = 0;
  for (let index = 1; index < elevations.length; index += 1) {
    const delta = elevations[index] - elevations[index - 1];
    if (delta > 0) {
      gain += delta;
    }
  }

  return gain;
}

async function fetchStravaActivityStreams(
  accessToken: string,
  activityId: number,
): Promise<StravaActivityStreamsResponse | null> {
  const url = new URL(`https://www.strava.com/api/v3/activities/${activityId}/streams`);
  url.searchParams.set(
    "keys",
    "latlng,altitude,velocity_smooth,heartrate,cadence,watts,temp,time",
  );
  url.searchParams.set("key_by_type", "true");

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  });

  if (!response.ok) {
    return null;
  }

  return (await response.json()) as StravaActivityStreamsResponse;
}

function mergeActivityWithStreams(
  activity: ImportedActivity,
  streams: StravaActivityStreamsResponse,
): RoutePoint[] {
  const latLng = streams.latlng?.data ?? [];
  const altitude = streams.altitude?.data ?? [];
  const speed = streams.velocity_smooth?.data ?? [];
  const heartRate = streams.heartrate?.data ?? [];
  const cadence = streams.cadence?.data ?? [];
  const watts = streams.watts?.data ?? [];
  const temperature = streams.temp?.data ?? [];
  const time = streams.time?.data ?? [];
  const activityStart = new Date(activity.startedAt).getTime();

  let routePoints: RoutePoint[] = [];

  if (latLng.length > 1) {
    const mapped = latLng.map((pair, index): RoutePoint | null => {
      const lat = pair?.[0];
      const lon = pair?.[1];
      const offsetSeconds = time[index];

      if (typeof lat !== "number" || typeof lon !== "number") {
        return null;
      }

      return {
        lat,
        lon,
        elevation: typeof altitude[index] === "number" ? altitude[index] : null,
        speedMps: typeof speed[index] === "number" ? speed[index] : null,
        heartRate: typeof heartRate[index] === "number" ? heartRate[index] : null,
        cadence: typeof cadence[index] === "number" ? cadence[index] : null,
        power: typeof watts[index] === "number" ? watts[index] : null,
        temperatureC: typeof temperature[index] === "number" ? temperature[index] : null,
        timestamp:
          typeof offsetSeconds === "number"
            ? new Date(activityStart + offsetSeconds * 1000).toISOString()
            : null,
      };
    });

    routePoints = mapped.filter((point): point is RoutePoint => point !== null);
  } else if (activity.routePoints.length > 1 && altitude.length === activity.routePoints.length) {
    routePoints = activity.routePoints.map((point, index) => ({
      ...point,
      elevation: typeof altitude[index] === "number" ? altitude[index] : point.elevation ?? null,
      speedMps: typeof speed[index] === "number" ? speed[index] : point.speedMps ?? null,
      heartRate: typeof heartRate[index] === "number" ? heartRate[index] : point.heartRate ?? null,
      cadence: typeof cadence[index] === "number" ? cadence[index] : point.cadence ?? null,
      power: typeof watts[index] === "number" ? watts[index] : point.power ?? null,
      temperatureC:
        typeof temperature[index] === "number"
          ? temperature[index]
          : point.temperatureC ?? null,
    }));
  } else {
    routePoints = activity.routePoints;
  }

  return downsampleRoutePoints(routePoints);
}

function normaliseStravaSport(value: string | null | undefined): ActivitySport {
  const sport = String(value ?? "").toLowerCase();

  if (
    ["ride", "cycling", "bike", "mountainbike", "gravel", "ebike"].some((entry) =>
      sport.includes(entry),
    )
  ) {
    return "cycling";
  }

  if (["run", "running", "trailrun", "walk", "hike"].some((entry) => sport.includes(entry))) {
    return "running";
  }

  return "other";
}

function mapStravaActivity(activity: StravaSummaryActivity): ImportedActivity {
  const routePoints =
    activity.map?.summary_polyline ? decodePolyline(activity.map.summary_polyline) : [];
  const sport = normaliseStravaSport(activity.sport_type || activity.type);

  return {
    sourceFilename: `strava:${activity.id}`,
    sourceFormat: "strava",
    sourceHash: `strava:${activity.id}`,
    title: activity.name || `Actividad ${activity.id}`,
    sport,
    subSport: activity.sport_type || activity.type || null,
    startedAt: new Date(activity.start_date).toISOString(),
    durationSeconds: activity.moving_time ?? null,
    elapsedSeconds: activity.elapsed_time ?? activity.moving_time ?? null,
    distanceMeters: activity.distance ?? null,
    elevationGainMeters: activity.total_elevation_gain ?? null,
    avgHeartRate: activity.average_heartrate ?? null,
    maxHeartRate: activity.max_heartrate ?? null,
    avgSpeedMps: activity.average_speed ?? null,
    maxSpeedMps: activity.max_speed ?? null,
    avgPower: activity.average_watts ?? null,
    maxPower: activity.max_watts ?? null,
    calories: null,
    routePoints,
    rawSummary: JSON.stringify(activity, null, 2),
  };
}

export function extractStravaActivityId(source: string): number | null {
  const match = source.match(/^strava:(\d+)$/);
  if (!match) {
    return null;
  }

  const parsed = Number(match[1]);
  return Number.isFinite(parsed) ? parsed : null;
}

export async function syncStravaActivities() {
  const connection = await ensureValidStravaConnection();
  const latestStartedAt = connection.lastSyncedAt || getLatestStravaStartedAt();
  const afterEpoch = latestStartedAt
    ? Math.max(0, Math.floor(new Date(latestStartedAt).getTime() / 1000) - 86400)
    : Math.floor(Date.now() / 1000) - INITIAL_SYNC_LOOKBACK_DAYS * 24 * 60 * 60;
  const activities = await fetchStravaActivities(connection.accessToken, afterEpoch);

  let imported = 0;
  let duplicates = 0;

  for (const activity of activities) {
    const result = saveImportedActivity(mapStravaActivity(activity));

    if (result.kind === "duplicate") {
      duplicates += 1;
    } else {
      imported += 1;
    }
  }

  const syncedAt = new Date().toISOString();
  updateStravaLastSyncedAt(connection.athleteId, syncedAt);

  return {
    athleteName: connection.athleteName,
    fetched: activities.length,
    imported,
    duplicates,
    syncedAt,
  };
}

function countElevationPoints(points: RoutePoint[]): number {
  return points.filter(
    (point) => typeof point.elevation === "number" && Number.isFinite(point.elevation),
  ).length;
}

export async function enrichStoredStravaActivityStreams(
  activityId: string,
): Promise<{ updated: boolean; reason?: string }> {
  const activity = getActivityById(activityId);

  if (!activity) {
    return { updated: false, reason: "activity_not_found" };
  }

  if (activity.sourceFormat !== "strava") {
    return { updated: false, reason: "not_strava" };
  }

  const stravaId =
    extractStravaActivityId(activity.sourceHash) ??
    extractStravaActivityId(activity.sourceFilename);

  if (!stravaId) {
    return { updated: false, reason: "missing_strava_id" };
  }

  let connection: StravaConnection;
  try {
    connection = await ensureValidStravaConnection();
  } catch {
    return { updated: false, reason: "not_connected" };
  }

  const streams = await fetchStravaActivityStreams(connection.accessToken, stravaId);

  if (!streams) {
    return { updated: false, reason: "stream_error" };
  }

  const routePoints = mergeActivityWithStreams(activity, streams);

  if (routePoints.length < 2) {
    return { updated: false, reason: "missing_points" };
  }

  const hasEnoughElevation = countElevationPoints(routePoints) >= 2;

  if (!hasEnoughElevation) {
    return { updated: false, reason: "missing_elevation" };
  }

  const speedSeries = routePoints.map((point) => point.speedMps ?? null);
  const heartSeries = routePoints.map((point) => point.heartRate ?? null);
  const powerSeries = routePoints.map((point) => point.power ?? null);

  const updated = updateActivityStreamData({
    id: activity.id,
    routePoints,
    elevationGainMeters: computeElevationGain(routePoints),
    avgSpeedMps: average(speedSeries),
    maxSpeedMps: maximum(speedSeries),
    avgHeartRate: average(heartSeries),
    maxHeartRate: maximum(heartSeries),
    avgPower: average(powerSeries),
    maxPower: maximum(powerSeries),
  });

  return { updated, reason: updated ? undefined : "db_update_failed" };
}

async function fetchStravaDetailedActivity(
  accessToken: string,
  activityId: number,
): Promise<StravaDetailedActivity> {
  const url = new URL(`https://www.strava.com/api/v3/activities/${activityId}`);
  url.searchParams.set("include_all_efforts", "true");

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`No se pudo descargar el detalle de segmentos: ${text}`);
  }

  return (await response.json()) as StravaDetailedActivity;
}

async function fetchStravaSegmentDetail(
  accessToken: string,
  segmentId: number,
): Promise<StravaSegmentDetail | null> {
  const response = await fetch(`https://www.strava.com/api/v3/segments/${segmentId}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  });

  if (!response.ok) {
    return null;
  }

  return (await response.json()) as StravaSegmentDetail;
}

async function fetchStravaSegmentLeaderboardTop(
  accessToken: string,
  segmentId: number,
): Promise<{ komTimeSeconds: number | null; komAthleteName: string | null } | null> {
  const url = new URL(`https://www.strava.com/api/v3/segments/${segmentId}/leaderboard`);
  url.searchParams.set("top_results_limit", "1");

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  });

  if (!response.ok) {
    return null;
  }

  const payload = (await response.json()) as StravaSegmentLeaderboardResponse;
  const first = payload.entries?.[0];

  return {
    komTimeSeconds: first?.elapsed_time ?? null,
    komAthleteName: first?.athlete_name ?? null,
  };
}

async function fetchStravaAthleteSegmentStats(
  accessToken: string,
  segmentId: number,
  athleteId: number,
): Promise<{
  athleteBestTimeSeconds: number | null;
  athleteLatestTimeSeconds: number | null;
  athleteLatestEffortAt: string | null;
  komTimeSeconds: number | null;
  komAthleteName: string | null;
}> {
  const url = new URL(`https://www.strava.com/api/v3/segments/${segmentId}/all_efforts`);
  const efforts: StravaSegmentAllEffort[] = [];

  for (let page = 1; page <= 5; page += 1) {
    url.searchParams.set("per_page", "200");
    url.searchParams.set("page", String(page));

    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      cache: "no-store",
    });

    if (!response.ok) {
      if (page === 1) {
        return {
          athleteBestTimeSeconds: null,
          athleteLatestTimeSeconds: null,
          athleteLatestEffortAt: null,
          komTimeSeconds: null,
          komAthleteName: null,
        };
      }
      break;
    }

    const pageEfforts = (await response.json()) as StravaSegmentAllEffort[];
    efforts.push(...pageEfforts);

    if (pageEfforts.length < 200) {
      break;
    }
  }
  const allRanked = efforts
    .map((effort) => ({
      effort,
      seconds: typeof effort.elapsed_time === "number" && effort.elapsed_time > 0
        ? effort.elapsed_time
        : null,
    }))
    .filter((item): item is { effort: StravaSegmentAllEffort; seconds: number } => item.seconds !== null)
    .sort((left, right) => left.seconds - right.seconds);
  const komCandidate = allRanked[0];
  const komCandidateFullName = [
    komCandidate?.effort.athlete?.firstname,
    komCandidate?.effort.athlete?.lastname,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();
  const komCandidateName =
    komCandidate?.effort.athlete_name ??
    (komCandidateFullName || komCandidate?.effort.athlete?.username || null);
  const mine = efforts.filter((effort) => effort.athlete?.id === athleteId);

  if (mine.length === 0) {
    return {
      athleteBestTimeSeconds: null,
      athleteLatestTimeSeconds: null,
      athleteLatestEffortAt: null,
      komTimeSeconds: komCandidate?.seconds ?? null,
      komAthleteName: komCandidateName,
    };
  }

  const times = mine
    .map((effort) => effort.elapsed_time)
    .filter((value): value is number => typeof value === "number" && value > 0);

  const latest = [...mine].sort((left, right) => {
    const leftDate = new Date(left.start_date_local ?? left.start_date ?? "").getTime();
    const rightDate = new Date(right.start_date_local ?? right.start_date ?? "").getTime();
    return rightDate - leftDate;
  })[0];

  return {
    athleteBestTimeSeconds: times.length > 0 ? Math.min(...times) : null,
    athleteLatestTimeSeconds:
      typeof latest?.elapsed_time === "number" ? latest.elapsed_time : null,
    athleteLatestEffortAt: latest?.start_date_local ?? latest?.start_date ?? null,
    komTimeSeconds: komCandidate?.seconds ?? null,
    komAthleteName: komCandidateName,
  };
}

function resolveElevationGain(
  effortSegment: StravaSegmentEffort["segment"],
  detail: StravaSegmentDetail | null,
): number | null {
  const high = detail?.elevation_high ?? effortSegment?.elevation_high ?? null;
  const low = detail?.elevation_low ?? effortSegment?.elevation_low ?? null;

  if (typeof high === "number" && typeof low === "number") {
    return high - low;
  }

  return null;
}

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

function findNearestRouteIndex(
  points: RoutePoint[],
  target: { lat: number; lon: number } | null,
): number | null {
  if (!target || points.length === 0) {
    return null;
  }

  let bestIndex = -1;
  let bestDistance = Number.POSITIVE_INFINITY;

  for (let index = 0; index < points.length; index += 1) {
    const point = points[index];
    const distance = haversineMeters(
      { lat: point.lat, lon: point.lon },
      { lat: target.lat, lon: target.lon },
    );

    if (distance < bestDistance) {
      bestDistance = distance;
      bestIndex = index;
    }
  }

  return bestIndex >= 0 ? bestIndex : null;
}

export async function syncStravaSegmentsForActivity(activityId: string): Promise<{
  activityTitle: string;
  activityStravaId: number;
  importedEfforts: number;
  uniqueSegments: number;
  summaries: SegmentSummary[];
}> {
  const activity = getActivityById(activityId);

  if (!activity) {
    throw new Error("No se encontro la actividad.");
  }

  if (activity.sourceFormat !== "strava") {
    throw new Error("Los segmentos importables por ahora solo aplican a actividades de Strava.");
  }

  const stravaId =
    extractStravaActivityId(activity.sourceHash) ??
    extractStravaActivityId(activity.sourceFilename);

  if (!stravaId) {
    throw new Error("No se pudo identificar el ID de Strava de esta actividad.");
  }

  const connection = await ensureValidStravaConnection();
  const detailed = await fetchStravaDetailedActivity(connection.accessToken, stravaId);
  const efforts = detailed.segment_efforts ?? [];

  const uniqueSegmentIds = [...new Set(efforts.map((effort) => effort.segment?.id).filter(Boolean))] as number[];
  const segmentDetailMap = new Map<number, StravaSegmentDetail | null>();
  const leaderboardTopMap = new Map<number, { komTimeSeconds: number | null; komAthleteName: string | null } | null>();
  const athleteStatsMap = new Map<
    number,
    {
      athleteBestTimeSeconds: number | null;
      athleteLatestTimeSeconds: number | null;
      athleteLatestEffortAt: string | null;
      komTimeSeconds: number | null;
      komAthleteName: string | null;
    }
  >();

  for (const segmentId of uniqueSegmentIds) {
    const detail = await fetchStravaSegmentDetail(connection.accessToken, segmentId);
    segmentDetailMap.set(segmentId, detail);
    const leaderboardTop = await fetchStravaSegmentLeaderboardTop(connection.accessToken, segmentId);
    leaderboardTopMap.set(segmentId, leaderboardTop);
    const athleteStats = await fetchStravaAthleteSegmentStats(
      connection.accessToken,
      segmentId,
      connection.athleteId,
    );
    athleteStatsMap.set(segmentId, athleteStats);
  }

  const mappedEfforts: Array<{
    effortId: number;
    segmentId: number;
    name: string;
    elapsedTimeSeconds: number | null;
    movingTimeSeconds: number | null;
    startedAt: string | null;
    startIndex: number | null;
    endIndex: number | null;
    komRank: number | null;
    prRank: number | null;
    segment: {
      name: string;
      distanceMeters: number | null;
      elevationGainMeters: number | null;
      averageGrade: number | null;
      maxGrade: number | null;
      komTimeSeconds: number | null;
      komAthleteName: string | null;
      athleteBestTimeSeconds: number | null;
      athleteLatestTimeSeconds: number | null;
      athleteLatestEffortAt: string | null;
    };
  }> = [];

  for (const effort of efforts) {
    const segmentId = effort.segment?.id;
    if (!segmentId || !effort.id) {
      continue;
    }

    const detail = segmentDetailMap.get(segmentId) ?? null;
    const leaderboardTop = leaderboardTopMap.get(segmentId) ?? null;
    const athleteStats = athleteStatsMap.get(segmentId) ?? {
      athleteBestTimeSeconds: null,
      athleteLatestTimeSeconds: null,
      athleteLatestEffortAt: null,
      komTimeSeconds: null,
      komAthleteName: null,
    };
    const segmentStart =
      detail?.start_latlng && detail.start_latlng.length === 2
        ? { lat: detail.start_latlng[0], lon: detail.start_latlng[1] }
        : null;
    const segmentEnd =
      detail?.end_latlng && detail.end_latlng.length === 2
        ? { lat: detail.end_latlng[0], lon: detail.end_latlng[1] }
        : null;
    const startIndex = findNearestRouteIndex(activity.routePoints, segmentStart);
    const endIndex = findNearestRouteIndex(activity.routePoints, segmentEnd);
    const ordered =
      startIndex !== null && endIndex !== null
        ? startIndex <= endIndex
          ? { start: startIndex, end: endIndex }
          : { start: endIndex, end: startIndex }
        : null;

    mappedEfforts.push({
      effortId: effort.id,
      segmentId,
      name: effort.name || effort.segment?.name || `Segmento ${segmentId}`,
      elapsedTimeSeconds: effort.elapsed_time ?? null,
      movingTimeSeconds: effort.moving_time ?? null,
      startedAt: effort.start_date_local ?? effort.start_date ?? null,
      startIndex: ordered?.start ?? null,
      endIndex: ordered?.end ?? null,
      komRank: effort.kom_rank ?? null,
      prRank: effort.pr_rank ?? null,
      segment: {
        name: detail?.name ?? effort.segment?.name ?? `Segmento ${segmentId}`,
        distanceMeters: detail?.distance ?? effort.segment?.distance ?? null,
        elevationGainMeters: resolveElevationGain(effort.segment, detail),
        averageGrade: detail?.average_grade ?? effort.segment?.average_grade ?? null,
        maxGrade: detail?.maximum_grade ?? effort.segment?.maximum_grade ?? null,
        komTimeSeconds:
          detail?.xoms?.kom?.elapsed_time ??
          leaderboardTop?.komTimeSeconds ??
          athleteStats.komTimeSeconds ??
          null,
        komAthleteName:
          detail?.xoms?.kom?.athlete_name ??
          leaderboardTop?.komAthleteName ??
          athleteStats.komAthleteName ??
          null,
        athleteBestTimeSeconds: athleteStats.athleteBestTimeSeconds,
        athleteLatestTimeSeconds: athleteStats.athleteLatestTimeSeconds,
        athleteLatestEffortAt: athleteStats.athleteLatestEffortAt,
      },
    });
  }

  saveStravaSegmentsForActivity({
    activityId: activity.id,
    activityStravaId: stravaId,
    efforts: mappedEfforts,
  });

  return {
    activityTitle: activity.title,
    activityStravaId: stravaId,
    importedEfforts: mappedEfforts.length,
    uniqueSegments: uniqueSegmentIds.length,
    summaries: getStravaSegmentSummariesForActivity(activity.id),
  };
}
