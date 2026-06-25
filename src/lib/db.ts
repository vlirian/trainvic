import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

import Database from "better-sqlite3";

import type {
  ActivityRecord,
  ActivityPhoto,
  ChallengeProgress,
  ChallengeRecord,
  CustomSegmentSummary,
  GarminSegmentExport,
  HabitSummary,
  ImportResult,
  ImportedActivity,
  SavedRouteSummary,
  SegmentSummary,
  StravaConnection,
} from "@/lib/types";

// En producción, apunta TRAINVIC_DATA_DIR a un volumen persistente (p. ej. /data)
// para que la base de datos sobreviva a reinicios y despliegues.
const dataDirectory = process.env.TRAINVIC_DATA_DIR
  ? path.resolve(process.env.TRAINVIC_DATA_DIR)
  : path.join(process.cwd(), "data");
const databasePath = path.join(dataDirectory, "trainvic.sqlite");

fs.mkdirSync(dataDirectory, { recursive: true });

const db = new Database(databasePath);

db.pragma("journal_mode = WAL");

db.exec(`
  CREATE TABLE IF NOT EXISTS activities (
    id TEXT PRIMARY KEY,
    source_filename TEXT NOT NULL,
    source_format TEXT NOT NULL,
    source_hash TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    sport TEXT NOT NULL,
    sub_sport TEXT,
    started_at TEXT NOT NULL,
    duration_seconds REAL,
    elapsed_seconds REAL,
    distance_meters REAL,
    elevation_gain_meters REAL,
    avg_heart_rate REAL,
    max_heart_rate REAL,
    avg_speed_mps REAL,
    max_speed_mps REAL,
    avg_power REAL,
    max_power REAL,
    calories REAL,
    route_json TEXT,
    raw_summary TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS strava_connections (
    athlete_id INTEGER PRIMARY KEY,
    athlete_name TEXT NOT NULL,
    scope TEXT NOT NULL,
    access_token TEXT NOT NULL,
    refresh_token TEXT NOT NULL,
    expires_at INTEGER NOT NULL,
    last_synced_at TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS challenges (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    sport TEXT NOT NULL,
    metric TEXT NOT NULL,
    target_value REAL NOT NULL,
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL,
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS saved_routes (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    sport TEXT NOT NULL,
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS saved_route_activities (
    route_id TEXT NOT NULL,
    activity_id TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (route_id, activity_id)
  );
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS strava_segments (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    distance_meters REAL,
    elevation_gain_meters REAL,
    average_grade REAL,
    max_grade REAL,
    kom_time_seconds REAL,
    kom_athlete_name TEXT,
    athlete_best_time_seconds REAL,
    athlete_latest_time_seconds REAL,
    athlete_latest_effort_at TEXT,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS strava_segment_efforts (
    effort_id INTEGER PRIMARY KEY,
    activity_id TEXT NOT NULL,
    activity_strava_id INTEGER NOT NULL,
    segment_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    elapsed_time_seconds REAL,
    moving_time_seconds REAL,
    started_at TEXT,
    start_index INTEGER,
    end_index INTEGER,
    kom_rank INTEGER,
    pr_rank INTEGER,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`);

db.exec(`
  CREATE INDEX IF NOT EXISTS idx_strava_segment_efforts_activity
  ON strava_segment_efforts (activity_id);
`);

db.exec(`
  CREATE INDEX IF NOT EXISTS idx_strava_segment_efforts_segment
  ON strava_segment_efforts (segment_id);
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS custom_segments (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    sport TEXT NOT NULL,
    start_lat REAL NOT NULL,
    start_lon REAL NOT NULL,
    end_lat REAL NOT NULL,
    end_lon REAL NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS custom_segment_attempts (
    segment_id TEXT NOT NULL,
    activity_id TEXT NOT NULL,
    start_index INTEGER NOT NULL,
    end_index INTEGER NOT NULL,
    distance_meters REAL,
    duration_seconds REAL,
    elevation_gain_meters REAL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (segment_id, activity_id)
  );
`);

try {
  db.exec("ALTER TABLE strava_segment_efforts ADD COLUMN start_index INTEGER");
} catch {
  // column already exists
}

try {
  db.exec("ALTER TABLE strava_segment_efforts ADD COLUMN end_index INTEGER");
} catch {
  // column already exists
}

try {
  db.exec("ALTER TABLE strava_segments ADD COLUMN athlete_best_time_seconds REAL");
} catch {
  // column already exists
}

try {
  db.exec("ALTER TABLE strava_segments ADD COLUMN athlete_latest_time_seconds REAL");
} catch {
  // column already exists
}

try {
  db.exec("ALTER TABLE strava_segments ADD COLUMN athlete_latest_effort_at TEXT");
} catch {
  // column already exists
}

db.exec(`
  CREATE TABLE IF NOT EXISTS activity_photos (
    id TEXT PRIMARY KEY,
    activity_id TEXT NOT NULL,
    image_url TEXT NOT NULL,
    caption TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS habits (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    color TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS habit_logs (
    habit_id TEXT NOT NULL,
    day_date TEXT NOT NULL,
    completed INTEGER NOT NULL DEFAULT 1,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (habit_id, day_date)
  );
`);

db.exec(`
  CREATE INDEX IF NOT EXISTS idx_habit_logs_day_date
  ON habit_logs (day_date);
`);

const defaultHabits: Array<{ id: string; name: string; color: string }> = [
  { id: "sin_azucar", name: "Sin Azúcar", color: "#22d3ee" },
  { id: "sin_alcohol", name: "Sin Alcohol", color: "#f97316" },
  { id: "leer", name: "Leer", color: "#38bdf8" },
  { id: "meditar", name: "Meditar", color: "#a78bfa" },
  { id: "agua", name: "Agua", color: "#14b8a6" },
  { id: "dormir_7h", name: "Dormir 7h+", color: "#60a5fa" },
  { id: "estirar", name: "Estirar", color: "#34d399" },
  { id: "caminar", name: "Caminar 8k pasos", color: "#f59e0b" },
];

const insertDefaultHabitStatement = db.prepare(`
  INSERT OR IGNORE INTO habits (
    id,
    name,
    color
  ) VALUES (
    @id,
    @name,
    @color
  )
`);

for (const habit of defaultHabits) {
  insertDefaultHabitStatement.run(habit);
}

type ActivityRow = {
  id: string;
  source_filename: string;
  source_format: ActivityRecord["sourceFormat"];
  source_hash: string;
  title: string;
  sport: ActivityRecord["sport"];
  sub_sport: string | null;
  started_at: string;
  duration_seconds: number | null;
  elapsed_seconds: number | null;
  distance_meters: number | null;
  elevation_gain_meters: number | null;
  avg_heart_rate: number | null;
  max_heart_rate: number | null;
  avg_speed_mps: number | null;
  max_speed_mps: number | null;
  avg_power: number | null;
  max_power: number | null;
  calories: number | null;
  route_json: string | null;
  raw_summary: string | null;
  created_at: string;
};

type ActivityLiteRow = Omit<ActivityRow, "route_json" | "raw_summary">;

type StravaConnectionRow = {
  athlete_id: number;
  athlete_name: string;
  scope: string;
  access_token: string;
  refresh_token: string;
  expires_at: number;
  last_synced_at: string | null;
  created_at: string;
  updated_at: string;
};

type ChallengeRow = {
  id: string;
  name: string;
  sport: ChallengeRecord["sport"];
  metric: ChallengeRecord["metric"];
  target_value: number;
  start_date: string;
  end_date: string;
  notes: string | null;
  created_at: string;
};

type SavedRouteRow = {
  id: string;
  name: string;
  sport: ActivityRecord["sport"];
  notes: string | null;
  created_at: string;
};

type SavedRouteAttemptRow = {
  route_id: string;
  route_name: string;
  route_sport: ActivityRecord["sport"];
  route_notes: string | null;
  route_created_at: string;
  activity_id: string | null;
  activity_title: string | null;
  activity_started_at: string | null;
  activity_duration_seconds: number | null;
  activity_distance_meters: number | null;
  activity_source_format: ActivityRecord["sourceFormat"] | null;
};

type ActivityRouteImportRow = {
  id: string;
  title: string;
  sport: ActivityRecord["sport"];
  started_at: string;
};

type StravaSegmentEffortRow = {
  effort_id: number;
  activity_id: string;
  activity_strava_id: number;
  segment_id: number;
  name: string;
  elapsed_time_seconds: number | null;
  moving_time_seconds: number | null;
  started_at: string | null;
  start_index: number | null;
  end_index: number | null;
  kom_rank: number | null;
  pr_rank: number | null;
  created_at: string;
};

type StravaSegmentRow = {
  id: number;
  name: string;
  distance_meters: number | null;
  elevation_gain_meters: number | null;
  average_grade: number | null;
  max_grade: number | null;
  kom_time_seconds: number | null;
  kom_athlete_name: string | null;
  athlete_best_time_seconds: number | null;
  athlete_latest_time_seconds: number | null;
  athlete_latest_effort_at: string | null;
  updated_at: string;
};

type CustomSegmentAttemptRow = {
  segment_id: string;
  segment_name: string;
  segment_sport: ActivityRecord["sport"];
  segment_created_at: string;
  segment_start_lat: number;
  segment_start_lon: number;
  segment_end_lat: number;
  segment_end_lon: number;
  activity_id: string | null;
  activity_title: string | null;
  activity_started_at: string | null;
  start_index: number | null;
  end_index: number | null;
  duration_seconds: number | null;
  distance_meters: number | null;
  elevation_gain_meters: number | null;
};

type CustomSegmentCreateResult = {
  kind: "created" | "duplicate";
  segment: CustomSegmentSummary;
  duplicateReason: "name" | "route" | "name_and_route" | null;
};

type ActivityPhotoRow = {
  id: string;
  activity_id: string;
  image_url: string;
  caption: string | null;
  created_at: string;
};

type HabitRow = {
  id: string;
  name: string;
  color: string;
  created_at: string;
};

type HabitLogRow = {
  habit_id: string;
  day_date: string;
  completed: number;
  updated_at: string;
};

function mapRow(row: ActivityRow): ActivityRecord {
  return {
    id: row.id,
    sourceFilename: row.source_filename,
    sourceFormat: row.source_format,
    sourceHash: row.source_hash,
    title: row.title,
    sport: row.sport,
    subSport: row.sub_sport,
    startedAt: row.started_at,
    durationSeconds: row.duration_seconds,
    elapsedSeconds: row.elapsed_seconds,
    distanceMeters: row.distance_meters,
    elevationGainMeters: row.elevation_gain_meters,
    avgHeartRate: row.avg_heart_rate,
    maxHeartRate: row.max_heart_rate,
    avgSpeedMps: row.avg_speed_mps,
    maxSpeedMps: row.max_speed_mps,
    avgPower: row.avg_power,
    maxPower: row.max_power,
    calories: row.calories,
    routePoints: row.route_json ? JSON.parse(row.route_json) : [],
    rawSummary: row.raw_summary,
    createdAt: row.created_at,
  };
}

function mapLiteRow(row: ActivityLiteRow): ActivityRecord {
  return {
    id: row.id,
    sourceFilename: row.source_filename,
    sourceFormat: row.source_format,
    sourceHash: row.source_hash,
    title: row.title,
    sport: row.sport,
    subSport: row.sub_sport,
    startedAt: row.started_at,
    durationSeconds: row.duration_seconds,
    elapsedSeconds: row.elapsed_seconds,
    distanceMeters: row.distance_meters,
    elevationGainMeters: row.elevation_gain_meters,
    avgHeartRate: row.avg_heart_rate,
    maxHeartRate: row.max_heart_rate,
    avgSpeedMps: row.avg_speed_mps,
    maxSpeedMps: row.max_speed_mps,
    avgPower: row.avg_power,
    maxPower: row.max_power,
    calories: row.calories,
    routePoints: [],
    rawSummary: null,
    createdAt: row.created_at,
  };
}

function mapStravaConnection(row: StravaConnectionRow): StravaConnection {
  return {
    athleteId: row.athlete_id,
    athleteName: row.athlete_name,
    scope: row.scope,
    accessToken: row.access_token,
    refreshToken: row.refresh_token,
    expiresAt: row.expires_at,
    lastSyncedAt: row.last_synced_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapActivityPhoto(row: ActivityPhotoRow): ActivityPhoto {
  return {
    id: row.id,
    activityId: row.activity_id,
    imageUrl: row.image_url,
    caption: row.caption,
    createdAt: row.created_at,
  };
}

function mapChallenge(row: ChallengeRow): ChallengeRecord {
  return {
    id: row.id,
    name: row.name,
    sport: row.sport,
    metric: row.metric,
    targetValue: row.target_value,
    startDate: row.start_date,
    endDate: row.end_date,
    notes: row.notes,
    createdAt: row.created_at,
  };
}

function computeChallengeXp(metric: ChallengeRecord["metric"], targetValue: number): number {
  const safeTarget = Math.max(targetValue, 1);

  if (metric === "distance") {
    return Math.round(Math.min(650, 45 + safeTarget * 2.4));
  }

  if (metric === "duration") {
    return Math.round(Math.min(650, 55 + safeTarget * 13));
  }

  if (metric === "elevation") {
    return Math.round(Math.min(650, 60 + safeTarget / 36));
  }

  return Math.round(Math.min(650, 35 + safeTarget * 16));
}

function toDateKey(value: Date): string {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function addDays(dateKey: string, days: number): string {
  const date = new Date(`${dateKey}T00:00:00`);
  date.setDate(date.getDate() + days);
  return toDateKey(date);
}

function calculateHabitStreak(logMap: Map<string, boolean>, todayKey: string): number {
  let cursor = todayKey;
  let streak = 0;

  while (logMap.get(cursor) === true) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }

  return streak;
}

function isValidDateKey(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

const selectByHashStatement = db.prepare<[string], ActivityRow>(
  "SELECT * FROM activities WHERE source_hash = ?",
);

const selectByIdStatement = db.prepare<[string], ActivityRow>(
  "SELECT * FROM activities WHERE id = ?",
);

const selectLatestStravaConnectionStatement = db.prepare<[], StravaConnectionRow>(`
  SELECT *
  FROM strava_connections
  ORDER BY datetime(updated_at) DESC
  LIMIT 1
`);

const listActivitiesStatement = db.prepare<[], ActivityRow>(`
  SELECT *
  FROM activities
  ORDER BY datetime(started_at) DESC, datetime(created_at) DESC
`);

const listActivitiesLiteStatement = db.prepare<[], ActivityLiteRow>(`
  SELECT
    id,
    source_filename,
    source_format,
    source_hash,
    title,
    sport,
    sub_sport,
    started_at,
    duration_seconds,
    elapsed_seconds,
    distance_meters,
    elevation_gain_meters,
    avg_heart_rate,
    max_heart_rate,
    avg_speed_mps,
    max_speed_mps,
    avg_power,
    max_power,
    calories,
    created_at
  FROM activities
  ORDER BY datetime(started_at) DESC, datetime(created_at) DESC
`);

const listActivitiesByDateRangeStatement = db.prepare<
  { date_from: string | null; date_to: string | null; max_rows: number },
  ActivityRow
>(`
  SELECT *
  FROM activities
  WHERE (@date_from IS NULL OR date(started_at) >= date(@date_from))
    AND (@date_to IS NULL OR date(started_at) <= date(@date_to))
  ORDER BY datetime(started_at) DESC, datetime(created_at) DESC
  LIMIT @max_rows
`);

const listChallengesStatement = db.prepare<[], ChallengeRow>(`
  SELECT *
  FROM challenges
  ORDER BY date(end_date) ASC, datetime(created_at) DESC
`);

const listHabitsStatement = db.prepare<[], HabitRow>(`
  SELECT *
  FROM habits
  ORDER BY datetime(created_at) ASC, name ASC
`);

const listHabitLogsStatement = db.prepare<
  { date_from: string; date_to: string },
  HabitLogRow
>(`
  SELECT *
  FROM habit_logs
  WHERE day_date >= @date_from
    AND day_date <= @date_to
  ORDER BY day_date ASC
`);

const selectHabitByIdStatement = db.prepare<[string], HabitRow>(
  "SELECT * FROM habits WHERE id = ?",
);

const listSavedRoutesWithAttemptsStatement = db.prepare<[], SavedRouteAttemptRow>(`
  SELECT
    r.id AS route_id,
    r.name AS route_name,
    r.sport AS route_sport,
    r.notes AS route_notes,
    r.created_at AS route_created_at,
    a.id AS activity_id,
    a.title AS activity_title,
    a.started_at AS activity_started_at,
    a.duration_seconds AS activity_duration_seconds,
    a.distance_meters AS activity_distance_meters,
    a.source_format AS activity_source_format
  FROM saved_routes r
  LEFT JOIN saved_route_activities ra ON ra.route_id = r.id
  LEFT JOIN activities a ON a.id = ra.activity_id
  ORDER BY datetime(r.created_at) DESC, datetime(a.started_at) ASC
`);

const insertActivityStatement = db.prepare(`
  INSERT INTO activities (
    id,
    source_filename,
    source_format,
    source_hash,
    title,
    sport,
    sub_sport,
    started_at,
    duration_seconds,
    elapsed_seconds,
    distance_meters,
    elevation_gain_meters,
    avg_heart_rate,
    max_heart_rate,
    avg_speed_mps,
    max_speed_mps,
    avg_power,
    max_power,
    calories,
    route_json,
    raw_summary
  ) VALUES (
    @id,
    @source_filename,
    @source_format,
    @source_hash,
    @title,
    @sport,
    @sub_sport,
    @started_at,
    @duration_seconds,
    @elapsed_seconds,
    @distance_meters,
    @elevation_gain_meters,
    @avg_heart_rate,
    @max_heart_rate,
    @avg_speed_mps,
    @max_speed_mps,
    @avg_power,
    @max_power,
    @calories,
    @route_json,
    @raw_summary
  )
`);

const upsertStravaConnectionStatement = db.prepare(`
  INSERT INTO strava_connections (
    athlete_id,
    athlete_name,
    scope,
    access_token,
    refresh_token,
    expires_at,
    last_synced_at
  ) VALUES (
    @athlete_id,
    @athlete_name,
    @scope,
    @access_token,
    @refresh_token,
    @expires_at,
    @last_synced_at
  )
  ON CONFLICT(athlete_id) DO UPDATE SET
    athlete_name = excluded.athlete_name,
    scope = excluded.scope,
    access_token = excluded.access_token,
    refresh_token = excluded.refresh_token,
    expires_at = excluded.expires_at,
    last_synced_at = excluded.last_synced_at,
    updated_at = CURRENT_TIMESTAMP
`);

const insertChallengeStatement = db.prepare(`
  INSERT INTO challenges (
    id,
    name,
    sport,
    metric,
    target_value,
    start_date,
    end_date,
    notes
  ) VALUES (
    @id,
    @name,
    @sport,
    @metric,
    @target_value,
    @start_date,
    @end_date,
    @notes
  )
`);

const deleteChallengeByIdStatement = db.prepare(`
  DELETE FROM challenges
  WHERE id = @id
`);

const upsertHabitLogStatement = db.prepare(`
  INSERT INTO habit_logs (
    habit_id,
    day_date,
    completed
  ) VALUES (
    @habit_id,
    @day_date,
    @completed
  )
  ON CONFLICT(habit_id, day_date) DO UPDATE SET
    completed = excluded.completed,
    updated_at = CURRENT_TIMESTAMP
`);

const insertSavedRouteStatement = db.prepare(`
  INSERT INTO saved_routes (
    id,
    name,
    sport,
    notes
  ) VALUES (
    @id,
    @name,
    @sport,
    @notes
  )
`);

const insertSavedRouteActivityStatement = db.prepare(`
  INSERT OR IGNORE INTO saved_route_activities (
    route_id,
    activity_id
  ) VALUES (
    @route_id,
    @activity_id
  )
`);

const selectSavedRouteByIdStatement = db.prepare<[string], SavedRouteRow>(
  "SELECT * FROM saved_routes WHERE id = ?",
);

const deleteSavedRouteActivitiesByRouteIdStatement = db.prepare(`
  DELETE FROM saved_route_activities
  WHERE route_id = @route_id
`);

const deleteSavedRouteByIdStatement = db.prepare(`
  DELETE FROM saved_routes
  WHERE id = @id
`);

const listUnassignedStravaActivitiesForRouteImportStatement = db.prepare<[], ActivityRouteImportRow>(`
  SELECT
    a.id,
    a.title,
    a.sport,
    a.started_at
  FROM activities a
  WHERE a.source_format = 'strava'
    AND NOT EXISTS (
      SELECT 1
      FROM saved_route_activities ra
      WHERE ra.activity_id = a.id
    )
  ORDER BY datetime(a.started_at) DESC
`);

const listUnassignedGarminActivitiesForRouteImportStatement = db.prepare<[], ActivityRouteImportRow>(`
  SELECT
    a.id,
    a.title,
    a.sport,
    a.started_at
  FROM activities a
  WHERE a.source_format IN ('fit', 'gpx', 'tcx')
    AND NOT EXISTS (
      SELECT 1
      FROM saved_route_activities ra
      WHERE ra.activity_id = a.id
    )
  ORDER BY datetime(a.started_at) DESC
`);

const countStravaActivitiesStatement = db.prepare<[], { total: number }>(`
  SELECT COUNT(*) as total
  FROM activities
  WHERE source_format = 'strava'
`);

const countGarminActivitiesStatement = db.prepare<[], { total: number }>(`
  SELECT COUNT(*) as total
  FROM activities
  WHERE source_format IN ('fit', 'gpx', 'tcx')
`);

const updateStravaTokensStatement = db.prepare(`
  UPDATE strava_connections
  SET access_token = @access_token,
      refresh_token = @refresh_token,
      expires_at = @expires_at,
      updated_at = CURRENT_TIMESTAMP
  WHERE athlete_id = @athlete_id
`);

const updateStravaLastSyncedStatement = db.prepare(`
  UPDATE strava_connections
  SET last_synced_at = @last_synced_at,
      updated_at = CURRENT_TIMESTAMP
  WHERE athlete_id = @athlete_id
`);

const selectLatestStravaStartedAtStatement = db.prepare<{ source_format: string }, { started_at: string }>(`
  SELECT started_at
  FROM activities
  WHERE source_format = @source_format
  ORDER BY datetime(started_at) DESC
  LIMIT 1
`);

const deleteStravaSegmentEffortsByActivityStatement = db.prepare(`
  DELETE FROM strava_segment_efforts
  WHERE activity_id = @activity_id
`);

const upsertStravaSegmentStatement = db.prepare(`
  INSERT INTO strava_segments (
    id,
    name,
    distance_meters,
    elevation_gain_meters,
    average_grade,
    max_grade,
    kom_time_seconds,
    kom_athlete_name,
    athlete_best_time_seconds,
    athlete_latest_time_seconds,
    athlete_latest_effort_at
  ) VALUES (
    @id,
    @name,
    @distance_meters,
    @elevation_gain_meters,
    @average_grade,
    @max_grade,
    @kom_time_seconds,
    @kom_athlete_name,
    @athlete_best_time_seconds,
    @athlete_latest_time_seconds,
    @athlete_latest_effort_at
  )
  ON CONFLICT(id) DO UPDATE SET
    name = excluded.name,
    distance_meters = excluded.distance_meters,
    elevation_gain_meters = excluded.elevation_gain_meters,
    average_grade = excluded.average_grade,
    max_grade = excluded.max_grade,
    kom_time_seconds = excluded.kom_time_seconds,
    kom_athlete_name = excluded.kom_athlete_name,
    athlete_best_time_seconds = excluded.athlete_best_time_seconds,
    athlete_latest_time_seconds = excluded.athlete_latest_time_seconds,
    athlete_latest_effort_at = excluded.athlete_latest_effort_at,
    updated_at = CURRENT_TIMESTAMP
`);

const insertStravaSegmentEffortStatement = db.prepare(`
  INSERT INTO strava_segment_efforts (
    effort_id,
    activity_id,
    activity_strava_id,
    segment_id,
    name,
    elapsed_time_seconds,
    moving_time_seconds,
    started_at,
    start_index,
    end_index,
    kom_rank,
    pr_rank
  ) VALUES (
    @effort_id,
    @activity_id,
    @activity_strava_id,
    @segment_id,
    @name,
    @elapsed_time_seconds,
    @moving_time_seconds,
    @started_at,
    @start_index,
    @end_index,
    @kom_rank,
    @pr_rank
  )
`);

const listStravaSegmentEffortsByActivityStatement = db.prepare<[string], StravaSegmentEffortRow>(`
  SELECT *
  FROM strava_segment_efforts
  WHERE activity_id = ?
  ORDER BY segment_id ASC, datetime(started_at) DESC, datetime(created_at) DESC
`);

const listStravaSegmentEffortsBySegmentStatement = db.prepare<[number], StravaSegmentEffortRow>(`
  SELECT *
  FROM strava_segment_efforts
  WHERE segment_id = ?
  ORDER BY datetime(started_at) DESC, datetime(created_at) DESC
`);

const selectStravaSegmentByIdStatement = db.prepare<[number], StravaSegmentRow>(
  "SELECT * FROM strava_segments WHERE id = ?",
);

const insertCustomSegmentStatement = db.prepare(`
  INSERT INTO custom_segments (
    id,
    name,
    sport,
    start_lat,
    start_lon,
    end_lat,
    end_lon
  ) VALUES (
    @id,
    @name,
    @sport,
    @start_lat,
    @start_lon,
    @end_lat,
    @end_lon
  )
`);

const upsertCustomSegmentAttemptStatement = db.prepare(`
  INSERT INTO custom_segment_attempts (
    segment_id,
    activity_id,
    start_index,
    end_index,
    distance_meters,
    duration_seconds,
    elevation_gain_meters
  ) VALUES (
    @segment_id,
    @activity_id,
    @start_index,
    @end_index,
    @distance_meters,
    @duration_seconds,
    @elevation_gain_meters
  )
  ON CONFLICT(segment_id, activity_id) DO UPDATE SET
    start_index = excluded.start_index,
    end_index = excluded.end_index,
    distance_meters = excluded.distance_meters,
    duration_seconds = excluded.duration_seconds,
    elevation_gain_meters = excluded.elevation_gain_meters,
    created_at = CURRENT_TIMESTAMP
`);

const deleteCustomSegmentAttemptsBySegmentStatement = db.prepare(`
  DELETE FROM custom_segment_attempts
  WHERE segment_id = @segment_id
`);

const listCustomSegmentsWithAttemptsStatement = db.prepare<[], CustomSegmentAttemptRow>(`
  SELECT
    s.id AS segment_id,
    s.name AS segment_name,
    s.sport AS segment_sport,
    s.created_at AS segment_created_at,
    s.start_lat AS segment_start_lat,
    s.start_lon AS segment_start_lon,
    s.end_lat AS segment_end_lat,
    s.end_lon AS segment_end_lon,
    a.id AS activity_id,
    a.title AS activity_title,
    a.started_at AS activity_started_at,
    csa.start_index AS start_index,
    csa.end_index AS end_index,
    csa.duration_seconds AS duration_seconds,
    csa.distance_meters AS distance_meters,
    csa.elevation_gain_meters AS elevation_gain_meters
  FROM custom_segments s
  LEFT JOIN custom_segment_attempts csa ON csa.segment_id = s.id
  LEFT JOIN activities a ON a.id = csa.activity_id
  ORDER BY datetime(s.created_at) DESC, datetime(a.started_at) DESC
`);

const deleteSavedRouteActivitiesByActivityStatement = db.prepare(`
  DELETE FROM saved_route_activities
  WHERE activity_id = @activity_id
`);

const deleteCustomSegmentAttemptsByActivityStatement = db.prepare(`
  DELETE FROM custom_segment_attempts
  WHERE activity_id = @activity_id
`);

const listActivityPhotosByActivityStatement = db.prepare<[string], ActivityPhotoRow>(`
  SELECT *
  FROM activity_photos
  WHERE activity_id = ?
  ORDER BY datetime(created_at) DESC
`);

const insertActivityPhotoStatement = db.prepare(`
  INSERT INTO activity_photos (
    id,
    activity_id,
    image_url,
    caption
  ) VALUES (
    @id,
    @activity_id,
    @image_url,
    @caption
  )
`);

const deleteActivityPhotosByActivityStatement = db.prepare(`
  DELETE FROM activity_photos
  WHERE activity_id = @activity_id
`);

const deleteActivityByIdStatement = db.prepare(`
  DELETE FROM activities
  WHERE id = @id
`);

const updateActivityStreamDataStatement = db.prepare(`
  UPDATE activities
  SET
    route_json = @route_json,
    elevation_gain_meters = COALESCE(@elevation_gain_meters, elevation_gain_meters),
    avg_heart_rate = COALESCE(@avg_heart_rate, avg_heart_rate),
    max_heart_rate = COALESCE(@max_heart_rate, max_heart_rate),
    avg_speed_mps = COALESCE(@avg_speed_mps, avg_speed_mps),
    max_speed_mps = COALESCE(@max_speed_mps, max_speed_mps),
    avg_power = COALESCE(@avg_power, avg_power),
    max_power = COALESCE(@max_power, max_power)
  WHERE id = @id
`);

export function getActivities(): ActivityRecord[] {
  return listActivitiesStatement.all().map(mapRow);
}

export function getActivitiesLite(): ActivityRecord[] {
  return listActivitiesLiteStatement.all().map(mapLiteRow);
}

export function getActivitiesByDateRange(
  dateFrom: string | null,
  dateTo: string | null,
  maxRows = 250,
): ActivityRecord[] {
  return listActivitiesByDateRangeStatement
    .all({
      date_from: dateFrom,
      date_to: dateTo,
      max_rows: Math.max(1, Math.min(maxRows, 1000)),
    })
    .map(mapRow);
}

export function updateActivityStreamData(input: {
  id: string;
  routePoints: ActivityRecord["routePoints"];
  elevationGainMeters?: number | null;
  avgHeartRate?: number | null;
  maxHeartRate?: number | null;
  avgSpeedMps?: number | null;
  maxSpeedMps?: number | null;
  avgPower?: number | null;
  maxPower?: number | null;
}): boolean {
  const result = updateActivityStreamDataStatement.run({
    id: input.id,
    route_json: JSON.stringify(input.routePoints),
    elevation_gain_meters: input.elevationGainMeters ?? null,
    avg_heart_rate: input.avgHeartRate ?? null,
    max_heart_rate: input.maxHeartRate ?? null,
    avg_speed_mps: input.avgSpeedMps ?? null,
    max_speed_mps: input.maxSpeedMps ?? null,
    avg_power: input.avgPower ?? null,
    max_power: input.maxPower ?? null,
  });

  return result.changes > 0;
}

export function getActivityById(id: string): ActivityRecord | null {
  const row = selectByIdStatement.get(id);
  return row ? mapRow(row) : null;
}

export function getActivityPhotos(activityId: string): ActivityPhoto[] {
  return listActivityPhotosByActivityStatement.all(activityId).map(mapActivityPhoto);
}

export function addActivityPhoto(input: {
  activityId: string;
  imageUrl: string;
  caption?: string | null;
}): ActivityPhoto {
  const id = crypto.randomUUID();

  insertActivityPhotoStatement.run({
    id,
    activity_id: input.activityId,
    image_url: input.imageUrl,
    caption: input.caption ?? null,
  });

  const created = listActivityPhotosByActivityStatement
    .all(input.activityId)
    .find((photo) => photo.id === id);

  if (!created) {
    throw new Error("No se pudo guardar la foto de la ruta.");
  }

  return mapActivityPhoto(created);
}

export function deleteActivityById(id: string): boolean {
  const transaction = db.transaction(() => {
    deleteSavedRouteActivitiesByActivityStatement.run({ activity_id: id });
    deleteStravaSegmentEffortsByActivityStatement.run({ activity_id: id });
    deleteCustomSegmentAttemptsByActivityStatement.run({ activity_id: id });
    deleteActivityPhotosByActivityStatement.run({ activity_id: id });
    return deleteActivityByIdStatement.run({ id }).changes;
  });

  return transaction() > 0;
}

export function getStravaConnection(): StravaConnection | null {
  const row = selectLatestStravaConnectionStatement.get();
  return row ? mapStravaConnection(row) : null;
}

export function saveStravaConnection(connection: {
  athleteId: number;
  athleteName: string;
  scope: string;
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  lastSyncedAt?: string | null;
}): StravaConnection {
  upsertStravaConnectionStatement.run({
    athlete_id: connection.athleteId,
    athlete_name: connection.athleteName,
    scope: connection.scope,
    access_token: connection.accessToken,
    refresh_token: connection.refreshToken,
    expires_at: connection.expiresAt,
    last_synced_at: connection.lastSyncedAt ?? null,
  });

  const saved = getStravaConnection();

  if (!saved) {
    throw new Error("No se pudo guardar la conexion de Strava.");
  }

  return saved;
}

export function updateStravaTokens(connection: {
  athleteId: number;
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
}): void {
  updateStravaTokensStatement.run({
    athlete_id: connection.athleteId,
    access_token: connection.accessToken,
    refresh_token: connection.refreshToken,
    expires_at: connection.expiresAt,
  });
}

export function updateStravaLastSyncedAt(athleteId: number, lastSyncedAt: string): void {
  updateStravaLastSyncedStatement.run({
    athlete_id: athleteId,
    last_synced_at: lastSyncedAt,
  });
}

export function getLatestStravaStartedAt(): string | null {
  const row = selectLatestStravaStartedAtStatement.get({ source_format: "strava" });
  return row?.started_at ?? null;
}

function pickEffortSeconds(row: StravaSegmentEffortRow): number | null {
  if (typeof row.elapsed_time_seconds === "number" && row.elapsed_time_seconds > 0) {
    return row.elapsed_time_seconds;
  }

  if (typeof row.moving_time_seconds === "number" && row.moving_time_seconds > 0) {
    return row.moving_time_seconds;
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

function normalizeSegmentName(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function listUniqueCustomSegmentRows(): CustomSegmentAttemptRow[] {
  const rows = listCustomSegmentsWithAttemptsStatement.all();
  const unique = new Map<string, CustomSegmentAttemptRow>();

  for (const row of rows) {
    if (!unique.has(row.segment_id)) {
      unique.set(row.segment_id, row);
    }
  }

  return [...unique.values()];
}

function findDuplicateCustomSegment(input: {
  sport: ActivityRecord["sport"];
  name: string;
  start: { lat: number; lon: number };
  end: { lat: number; lon: number };
}): { segmentId: string; reason: "name" | "route" | "name_and_route" } | null {
  const normalizedName = normalizeSegmentName(input.name);

  for (const row of listUniqueCustomSegmentRows()) {
    if (row.segment_sport !== input.sport) {
      continue;
    }

    const nameMatches = normalizeSegmentName(row.segment_name) === normalizedName;
    const startDistance = haversineMeters(
      { lat: row.segment_start_lat, lon: row.segment_start_lon },
      input.start,
    );
    const endDistance = haversineMeters(
      { lat: row.segment_end_lat, lon: row.segment_end_lon },
      input.end,
    );
    const routeMatches = startDistance <= 40 && endDistance <= 40;

    if (nameMatches && routeMatches) {
      return { segmentId: row.segment_id, reason: "name_and_route" };
    }

    if (routeMatches) {
      return { segmentId: row.segment_id, reason: "route" };
    }

    if (nameMatches) {
      return { segmentId: row.segment_id, reason: "name" };
    }
  }

  return null;
}

function findNearestRouteIndex(
  points: ActivityRecord["routePoints"],
  target: { lat: number; lon: number },
): { index: number; distanceMeters: number } | null {
  if (points.length === 0) {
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

  if (bestIndex < 0) {
    return null;
  }

  return { index: bestIndex, distanceMeters: bestDistance };
}

function computeSegmentMetricsFromIndexes(
  activity: ActivityRecord,
  startIndex: number,
  endIndex: number,
): { distanceMeters: number | null; durationSeconds: number | null; elevationGainMeters: number | null } {
  const start = Math.max(0, Math.min(startIndex, activity.routePoints.length - 1));
  const end = Math.max(0, Math.min(endIndex, activity.routePoints.length - 1));

  if (end <= start) {
    return {
      distanceMeters: null,
      durationSeconds: null,
      elevationGainMeters: null,
    };
  }

  let distanceMeters = 0;
  let elevationGainMeters = 0;

  for (let index = start + 1; index <= end; index += 1) {
    const previous = activity.routePoints[index - 1];
    const current = activity.routePoints[index];

    distanceMeters += haversineMeters(
      { lat: previous.lat, lon: previous.lon },
      { lat: current.lat, lon: current.lon },
    );

    if (
      typeof current.elevation === "number" &&
      typeof previous.elevation === "number" &&
      current.elevation > previous.elevation
    ) {
      elevationGainMeters += current.elevation - previous.elevation;
    }
  }

  const startTime = activity.routePoints[start]?.timestamp
    ? new Date(activity.routePoints[start].timestamp as string).getTime()
    : null;
  const endTime = activity.routePoints[end]?.timestamp
    ? new Date(activity.routePoints[end].timestamp as string).getTime()
    : null;

  let durationSeconds: number | null = null;

  if (startTime !== null && endTime !== null && endTime > startTime) {
    durationSeconds = (endTime - startTime) / 1000;
  } else if (
    typeof activity.durationSeconds === "number" &&
    activity.durationSeconds > 0 &&
    activity.routePoints.length > 1
  ) {
    durationSeconds =
      activity.durationSeconds * ((end - start) / (activity.routePoints.length - 1));
  }

  return {
    distanceMeters: Number.isFinite(distanceMeters) ? distanceMeters : null,
    durationSeconds: durationSeconds !== null && Number.isFinite(durationSeconds) ? durationSeconds : null,
    elevationGainMeters: Number.isFinite(elevationGainMeters) ? elevationGainMeters : null,
  };
}

export function saveStravaSegmentsForActivity(input: {
  activityId: string;
  activityStravaId: number;
    efforts: Array<{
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
    }>;
}): void {
  const transaction = db.transaction(() => {
    deleteStravaSegmentEffortsByActivityStatement.run({
      activity_id: input.activityId,
    });

    for (const effort of input.efforts) {
      upsertStravaSegmentStatement.run({
        id: effort.segmentId,
        name: effort.segment.name,
        distance_meters: effort.segment.distanceMeters,
        elevation_gain_meters: effort.segment.elevationGainMeters,
        average_grade: effort.segment.averageGrade,
        max_grade: effort.segment.maxGrade,
        kom_time_seconds: effort.segment.komTimeSeconds,
        kom_athlete_name: effort.segment.komAthleteName,
        athlete_best_time_seconds: effort.segment.athleteBestTimeSeconds,
        athlete_latest_time_seconds: effort.segment.athleteLatestTimeSeconds,
        athlete_latest_effort_at: effort.segment.athleteLatestEffortAt,
      });

      insertStravaSegmentEffortStatement.run({
        effort_id: effort.effortId,
        activity_id: input.activityId,
        activity_strava_id: input.activityStravaId,
        segment_id: effort.segmentId,
        name: effort.name,
        elapsed_time_seconds: effort.elapsedTimeSeconds,
        moving_time_seconds: effort.movingTimeSeconds,
        started_at: effort.startedAt,
        start_index: effort.startIndex,
        end_index: effort.endIndex,
        kom_rank: effort.komRank,
        pr_rank: effort.prRank,
      });
    }
  });

  transaction();
}

export function getStravaSegmentSummariesForActivity(activityId: string): SegmentSummary[] {
  const activityRows = listStravaSegmentEffortsByActivityStatement.all(activityId);

  if (activityRows.length === 0) {
    return [];
  }

  const grouped = new Map<number, StravaSegmentEffortRow[]>();

  for (const row of activityRows) {
    const existing = grouped.get(row.segment_id) ?? [];
    existing.push(row);
    grouped.set(row.segment_id, existing);
  }

  return [...grouped.entries()]
    .map(([segmentId, rowsForActivity]) => {
      const segment = selectStravaSegmentByIdStatement.get(segmentId);
      const allRows = listStravaSegmentEffortsBySegmentStatement.all(segmentId);
      const allTimes = allRows
        .map((row) => pickEffortSeconds(row))
        .filter((value): value is number => value !== null);
      const activityTimes = rowsForActivity
        .map((row) => pickEffortSeconds(row))
        .filter((value): value is number => value !== null);
      const bestActivityRow = [...rowsForActivity].sort((left, right) => {
        const leftTime = pickEffortSeconds(left) ?? Number.POSITIVE_INFINITY;
        const rightTime = pickEffortSeconds(right) ?? Number.POSITIVE_INFINITY;
        return leftTime - rightTime;
      })[0];

      const latestRow = [...allRows].sort((left, right) => {
        const leftDate = left.started_at ? new Date(left.started_at).getTime() : 0;
        const rightDate = right.started_at ? new Date(right.started_at).getTime() : 0;
        return rightDate - leftDate;
      })[0];
      const localBest = allTimes.length > 0 ? Math.min(...allTimes) : null;
      const localLatestTime = latestRow ? pickEffortSeconds(latestRow) : null;
      const localLatestAt = latestRow?.started_at ?? null;
      const storedLatestTime = segment?.athlete_latest_time_seconds ?? null;
      const storedLatestAt = segment?.athlete_latest_effort_at ?? null;
      const chooseStoredLatest =
        storedLatestTime !== null &&
        storedLatestAt !== null &&
        (localLatestAt === null || new Date(storedLatestAt).getTime() >= new Date(localLatestAt).getTime());
      const mergedBestCandidates = [segment?.athlete_best_time_seconds ?? null, localBest].filter(
        (value): value is number => typeof value === "number" && value > 0,
      );
      const mergedBest =
        mergedBestCandidates.length > 0 ? Math.min(...mergedBestCandidates) : null;

      return {
        segmentId,
        name: segment?.name ?? rowsForActivity[0]?.name ?? `Segmento ${segmentId}`,
        distanceMeters: segment?.distance_meters ?? null,
        elevationGainMeters: segment?.elevation_gain_meters ?? null,
        averageGrade: segment?.average_grade ?? null,
        maxGrade: segment?.max_grade ?? null,
        komTimeSeconds: segment?.kom_time_seconds ?? null,
        komAthleteName: segment?.kom_athlete_name ?? null,
        bestTimeSeconds: mergedBest,
        latestTimeSeconds: chooseStoredLatest ? storedLatestTime : localLatestTime ?? storedLatestTime,
        latestEffortAt: chooseStoredLatest ? storedLatestAt : localLatestAt ?? storedLatestAt,
        currentActivityBestTimeSeconds:
          activityTimes.length > 0 ? Math.min(...activityTimes) : null,
        currentActivityStartIndex: bestActivityRow?.start_index ?? null,
        currentActivityEndIndex: bestActivityRow?.end_index ?? null,
        attemptCount: allRows.length,
      } satisfies SegmentSummary;
    })
    .sort((left, right) => {
      if (left.currentActivityBestTimeSeconds === null) {
        return 1;
      }

      if (right.currentActivityBestTimeSeconds === null) {
        return -1;
      }

      return left.currentActivityBestTimeSeconds - right.currentActivityBestTimeSeconds;
    });
}

export function getCustomSegmentSummaries(): CustomSegmentSummary[] {
  const grouped = new Map<string, CustomSegmentSummary>();

  for (const row of listCustomSegmentsWithAttemptsStatement.all()) {
    const existing =
      grouped.get(row.segment_id) ??
      ({
        id: row.segment_id,
        name: row.segment_name,
        sport: row.segment_sport,
        createdAt: row.segment_created_at,
        attemptCount: 0,
        bestDurationSeconds: null,
        latestDurationSeconds: null,
        latestStartedAt: null,
        attempts: [],
      } satisfies CustomSegmentSummary);

    if (row.activity_id && row.activity_title && row.activity_started_at) {
      existing.attempts.push({
        activityId: row.activity_id,
        activityTitle: row.activity_title,
        startedAt: row.activity_started_at,
        durationSeconds: row.duration_seconds,
        distanceMeters: row.distance_meters,
        elevationGainMeters: row.elevation_gain_meters,
        startIndex: row.start_index,
        endIndex: row.end_index,
      });
    }

    grouped.set(row.segment_id, existing);
  }

  return [...grouped.values()].map((segment) => {
    const attempts = [...segment.attempts].sort((left, right) =>
      new Date(right.startedAt).getTime() - new Date(left.startedAt).getTime(),
    );
    const durations = attempts
      .map((attempt) => attempt.durationSeconds)
      .filter((value): value is number => typeof value === "number" && value > 0);

    return {
      ...segment,
      attempts,
      attemptCount: attempts.length,
      bestDurationSeconds: durations.length > 0 ? Math.min(...durations) : null,
      latestDurationSeconds: attempts[0]?.durationSeconds ?? null,
      latestStartedAt: attempts[0]?.startedAt ?? null,
    };
  });
}

export function getCustomSegmentExportsForGarmin(): GarminSegmentExport[] {
  const summaries = getCustomSegmentSummaries();
  const summaryById = new Map(summaries.map((item) => [item.id, item]));
  const exportsById = new Map<string, GarminSegmentExport>();

  for (const row of listCustomSegmentsWithAttemptsStatement.all()) {
    if (exportsById.has(row.segment_id)) {
      continue;
    }
    const summary = summaryById.get(row.segment_id);
    const latestAttempt = summary?.attempts[0];
    exportsById.set(row.segment_id, {
      id: row.segment_id,
      name: row.segment_name,
      sport: row.segment_sport,
      start: {
        lat: row.segment_start_lat,
        lon: row.segment_start_lon,
      },
      end: {
        lat: row.segment_end_lat,
        lon: row.segment_end_lon,
      },
      bestDurationSeconds: summary?.bestDurationSeconds ?? null,
      latestDurationSeconds: summary?.latestDurationSeconds ?? null,
      distanceMeters: latestAttempt?.distanceMeters ?? null,
      elevationGainMeters: latestAttempt?.elevationGainMeters ?? null,
    });
  }

  return [...exportsById.values()];
}

export function createCustomSegmentFromActivity(input: {
  activityId: string;
  name: string;
  startIndex: number;
  endIndex: number;
}): CustomSegmentCreateResult {
  const sourceActivity = getActivityById(input.activityId);

  if (!sourceActivity) {
    throw new Error("No se encontro la actividad base para crear el segmento.");
  }

  if (sourceActivity.routePoints.length < 2) {
    throw new Error("La actividad no tiene suficientes puntos GPS para crear un segmento.");
  }

  const startIndex = Math.max(0, Math.min(input.startIndex, sourceActivity.routePoints.length - 1));
  const endIndex = Math.max(0, Math.min(input.endIndex, sourceActivity.routePoints.length - 1));

  if (endIndex <= startIndex) {
    throw new Error("El tramo seleccionado no es valido.");
  }

  const startPoint = sourceActivity.routePoints[startIndex];
  const endPoint = sourceActivity.routePoints[endIndex];
  const duplicate = findDuplicateCustomSegment({
    sport: sourceActivity.sport,
    name: input.name,
    start: { lat: startPoint.lat, lon: startPoint.lon },
    end: { lat: endPoint.lat, lon: endPoint.lon },
  });

  if (duplicate) {
    const existing = getCustomSegmentSummaries().find(
      (segment) => segment.id === duplicate.segmentId,
    );

    if (!existing) {
      throw new Error("Se detecto un segmento duplicado, pero no se pudo recuperar.");
    }

    return {
      kind: "duplicate",
      segment: existing,
      duplicateReason: duplicate.reason,
    };
  }

  const segmentId = crypto.randomUUID();

  const segmentCreationTransaction = db.transaction(() => {
    insertCustomSegmentStatement.run({
      id: segmentId,
      name: input.name,
      sport: sourceActivity.sport,
      start_lat: startPoint.lat,
      start_lon: startPoint.lon,
      end_lat: endPoint.lat,
      end_lon: endPoint.lon,
    });

    deleteCustomSegmentAttemptsBySegmentStatement.run({
      segment_id: segmentId,
    });

    const allActivities = getActivities().filter((activity) => activity.sport === sourceActivity.sport);

    for (const activity of allActivities) {
      if (activity.routePoints.length < 2) {
        continue;
      }

      const nearestStart = findNearestRouteIndex(activity.routePoints, {
        lat: startPoint.lat,
        lon: startPoint.lon,
      });
      const nearestEnd = findNearestRouteIndex(activity.routePoints, {
        lat: endPoint.lat,
        lon: endPoint.lon,
      });

      if (!nearestStart || !nearestEnd) {
        continue;
      }

      if (nearestStart.distanceMeters > 250 || nearestEnd.distanceMeters > 250) {
        continue;
      }

      if (nearestEnd.index - nearestStart.index < 3) {
        continue;
      }

      const metrics = computeSegmentMetricsFromIndexes(
        activity,
        nearestStart.index,
        nearestEnd.index,
      );

      upsertCustomSegmentAttemptStatement.run({
        segment_id: segmentId,
        activity_id: activity.id,
        start_index: nearestStart.index,
        end_index: nearestEnd.index,
        distance_meters: metrics.distanceMeters,
        duration_seconds: metrics.durationSeconds,
        elevation_gain_meters: metrics.elevationGainMeters,
      });
    }
  });

  segmentCreationTransaction();

  const created = getCustomSegmentSummaries().find((segment) => segment.id === segmentId);

  if (!created) {
    throw new Error("No se pudo crear el segmento personalizado.");
  }

  return {
    kind: "created",
    segment: created,
    duplicateReason: null,
  };
}

export function getChallenges(): ChallengeProgress[] {
  const activities = getActivitiesLite();

  return listChallengesStatement.all().map((row) => {
    const challenge = mapChallenge(row);
    const relevantActivities = activities.filter((activity) => {
      const activityDate = activity.startedAt.slice(0, 10);
      const inDateRange =
        activityDate >= challenge.startDate && activityDate <= challenge.endDate;
      const inSport =
        challenge.sport === "all" ? true : activity.sport === challenge.sport;

      return inDateRange && inSport;
    });

    let progressValue = 0;

    if (challenge.metric === "distance") {
      progressValue =
        relevantActivities.reduce(
          (sum, activity) => sum + (activity.distanceMeters ?? 0),
          0,
        ) / 1000;
    } else if (challenge.metric === "elevation") {
      progressValue = relevantActivities.reduce(
        (sum, activity) => sum + (activity.elevationGainMeters ?? 0),
        0,
      );
    } else if (challenge.metric === "duration") {
      progressValue =
        relevantActivities.reduce(
          (sum, activity) => sum + (activity.durationSeconds ?? 0),
          0,
        ) / 3600;
    } else {
      progressValue = relevantActivities.length;
    }

    const progressRatio =
      challenge.targetValue > 0
        ? Math.min(progressValue / challenge.targetValue, 1)
        : 0;
    const completed = progressValue >= challenge.targetValue;
    const xpReward = computeChallengeXp(challenge.metric, challenge.targetValue);

    return {
      ...challenge,
      progressValue,
      progressRatio,
      completed,
      xpReward,
      xpEarned: completed ? xpReward : 0,
    };
  });
}

export function createChallenge(input: {
  name: string;
  sport: ChallengeRecord["sport"];
  metric: ChallengeRecord["metric"];
  targetValue: number;
  startDate: string;
  endDate: string;
  notes?: string | null;
}): ChallengeRecord {
  const id = crypto.randomUUID();

  insertChallengeStatement.run({
    id,
    name: input.name,
    sport: input.sport,
    metric: input.metric,
    target_value: input.targetValue,
    start_date: input.startDate,
    end_date: input.endDate,
    notes: input.notes ?? null,
  });

  const challenge = listChallengesStatement.all().find((item) => item.id === id);

  if (!challenge) {
    throw new Error("No se pudo crear el reto.");
  }

  return mapChallenge(challenge);
}

export function deleteChallengeById(id: string): boolean {
  return deleteChallengeByIdStatement.run({ id }).changes > 0;
}

export function getHabitsOverview(input?: {
  days?: number;
  endDate?: string;
}): HabitSummary[] {
  const todayKey = toDateKey(new Date());
  const endDate = input?.endDate && isValidDateKey(input.endDate) ? input.endDate : todayKey;
  const days = Math.max(7, Math.min(input?.days ?? 42, 365));
  const dateFrom = addDays(endDate, -(days - 1));
  const habits = listHabitsStatement.all();

  if (habits.length === 0) {
    return [];
  }

  const logsByHabitId = new Map<string, Map<string, boolean>>();
  const logRows = listHabitLogsStatement.all({ date_from: dateFrom, date_to: endDate });

  for (const row of logRows) {
    const currentLogs = logsByHabitId.get(row.habit_id) ?? new Map<string, boolean>();
    currentLogs.set(row.day_date, row.completed === 1);
    logsByHabitId.set(row.habit_id, currentLogs);
  }

  return habits.map((habit) => {
    const logMap = logsByHabitId.get(habit.id) ?? new Map<string, boolean>();
    const logs: HabitSummary["logs"] = [];
    let completedDays = 0;

    for (let index = 0; index < days; index += 1) {
      const date = addDays(dateFrom, index);
      const completed = logMap.get(date) === true;
      if (completed) {
        completedDays += 1;
      }
      logs.push({ date, completed });
    }

    return {
      id: habit.id,
      name: habit.name,
      color: habit.color,
      streakDays: calculateHabitStreak(logMap, endDate),
      completionRate: days > 0 ? completedDays / days : 0,
      logs,
    };
  });
}

export function setHabitCompletion(input: {
  habitId: string;
  date: string;
  completed: boolean;
}): HabitSummary[] {
  if (!isValidDateKey(input.date)) {
    throw new Error("La fecha del habito no es valida.");
  }

  const habit = selectHabitByIdStatement.get(input.habitId);
  if (!habit) {
    throw new Error("No se encontro el habito.");
  }

  upsertHabitLogStatement.run({
    habit_id: input.habitId,
    day_date: input.date,
    completed: input.completed ? 1 : 0,
  });

  return getHabitsOverview();
}

// El habito "Caminar 8k pasos" no tiene un recuento real de pasos (Strava/Garmin
// solo aportan entrenos), asi que lo aproximamos por distancia total del dia
// (a pie + bici). 8000 pasos ~= 6 km a pie equivalente. Solo marca cumplido los
// dias que alcanzan el umbral; nunca desmarca (no pisa registros manuales).
const STEP_HABIT_ID = "caminar";
const STEP_HABIT_MIN_METERS = 6000;

function toLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function syncStepHabitFromActivities(): number {
  const habit = selectHabitByIdStatement.get(STEP_HABIT_ID);
  if (!habit) {
    return 0;
  }

  const metersByDay = new Map<string, number>();
  for (const activity of getActivitiesLite()) {
    if (!activity.startedAt || !activity.distanceMeters) {
      continue;
    }
    const date = new Date(activity.startedAt);
    if (Number.isNaN(date.getTime())) {
      continue;
    }
    const key = toLocalDateKey(date);
    metersByDay.set(key, (metersByDay.get(key) ?? 0) + activity.distanceMeters);
  }

  let marked = 0;
  const applyMarks = db.transaction(() => {
    for (const [day, meters] of metersByDay.entries()) {
      if (meters >= STEP_HABIT_MIN_METERS && isValidDateKey(day)) {
        upsertHabitLogStatement.run({ habit_id: STEP_HABIT_ID, day_date: day, completed: 1 });
        marked += 1;
      }
    }
  });
  applyMarks();

  return marked;
}

export function getSavedRoutes(): SavedRouteSummary[] {
  const grouped = new Map<string, SavedRouteSummary>();

  for (const row of listSavedRoutesWithAttemptsStatement.all()) {
    const existing =
      grouped.get(row.route_id) ??
      ({
        id: row.route_id,
        name: row.route_name,
        sport: row.route_sport,
        notes: row.route_notes,
        createdAt: row.route_created_at,
        attempts: [],
        bestDurationSeconds: null,
      } satisfies SavedRouteSummary);

    if (row.activity_id && row.activity_title && row.activity_started_at) {
      existing.attempts.push({
        activityId: row.activity_id,
        title: row.activity_title,
        startedAt: row.activity_started_at,
        durationSeconds: row.activity_duration_seconds,
        distanceMeters: row.activity_distance_meters,
        sourceFormat: row.activity_source_format ?? "fit",
      });
    }

    grouped.set(row.route_id, existing);
  }

  return [...grouped.values()].map((route) => {
    const attempts = [...route.attempts].sort((left, right) => {
      if (left.durationSeconds === null) {
        return 1;
      }

      if (right.durationSeconds === null) {
        return -1;
      }

      return left.durationSeconds - right.durationSeconds;
    });
    const bestDurationSeconds = attempts.find(
      (attempt) => attempt.durationSeconds !== null,
    )?.durationSeconds ?? null;

    return {
      ...route,
      attempts,
      bestDurationSeconds,
    };
  });
}

export function createSavedRoute(input: {
  name: string;
  sport: ActivityRecord["sport"];
  notes?: string | null;
}): SavedRouteSummary {
  const id = crypto.randomUUID();

  insertSavedRouteStatement.run({
    id,
    name: input.name,
    sport: input.sport,
    notes: input.notes ?? null,
  });

  const route = selectSavedRouteByIdStatement.get(id);

  if (!route) {
    throw new Error("No se pudo crear el trayecto.");
  }

  return {
    id: route.id,
    name: route.name,
    sport: route.sport,
    notes: route.notes,
    createdAt: route.created_at,
    attempts: [],
    bestDurationSeconds: null,
  };
}

export function addActivityToSavedRoute(routeId: string, activityId: string): void {
  const activity = getActivityById(activityId);
  const route = selectSavedRouteByIdStatement.get(routeId);

  if (!route || !activity) {
    throw new Error("No se ha encontrado el trayecto o la actividad.");
  }

  if (activity.sport !== route.sport) {
    throw new Error("El deporte del trayecto y la actividad no coincide.");
  }

  insertSavedRouteActivityStatement.run({
    route_id: routeId,
    activity_id: activityId,
  });
}

export function deleteSavedRoute(id: string): boolean {
  const existing = selectSavedRouteByIdStatement.get(id);

  if (!existing) {
    return false;
  }

  db.transaction(() => {
    deleteSavedRouteActivitiesByRouteIdStatement.run({ route_id: id });
    deleteSavedRouteByIdStatement.run({ id });
  })();

  return true;
}

export function importSavedRoutesFromSource(
  source: "garmin" | "strava",
): { created: number; skipped: number } {
  const sourceLabel = source === "strava" ? "Strava" : "Garmin";
  const sourceRows =
    source === "strava"
      ? listUnassignedStravaActivitiesForRouteImportStatement.all()
      : listUnassignedGarminActivitiesForRouteImportStatement.all();
  const totalActivities =
    (source === "strava" ? countStravaActivitiesStatement.get() : countGarminActivitiesStatement.get())
      ?.total ?? 0;

  let created = 0;

  db.transaction(() => {
    for (const row of sourceRows) {
      const routeId = crypto.randomUUID();
      const routeDate = row.started_at.slice(0, 10);
      const routeName = `${row.title} · ${routeDate}`;

      insertSavedRouteStatement.run({
        id: routeId,
        name: routeName,
        sport: row.sport,
        notes: `Importado automáticamente desde ${sourceLabel}.`,
      });

      insertSavedRouteActivityStatement.run({
        route_id: routeId,
        activity_id: row.id,
      });

      created += 1;
    }
  })();

  return {
    created,
    skipped: Math.max(totalActivities - created, 0),
  };
}

export function saveImportedActivity(activity: ImportedActivity): ImportResult {
  const existing = selectByHashStatement.get(activity.sourceHash);

  if (existing) {
    return { kind: "duplicate", activity: mapRow(existing) };
  }

  const id = crypto.randomUUID();

  insertActivityStatement.run({
    id,
    source_filename: activity.sourceFilename,
    source_format: activity.sourceFormat,
    source_hash: activity.sourceHash,
    title: activity.title,
    sport: activity.sport,
    sub_sport: activity.subSport,
    started_at: activity.startedAt,
    duration_seconds: activity.durationSeconds,
    elapsed_seconds: activity.elapsedSeconds,
    distance_meters: activity.distanceMeters,
    elevation_gain_meters: activity.elevationGainMeters,
    avg_heart_rate: activity.avgHeartRate,
    max_heart_rate: activity.maxHeartRate,
    avg_speed_mps: activity.avgSpeedMps,
    max_speed_mps: activity.maxSpeedMps,
    avg_power: activity.avgPower,
    max_power: activity.maxPower,
    calories: activity.calories,
    route_json: JSON.stringify(activity.routePoints),
    raw_summary: activity.rawSummary,
  });

  const inserted = getActivityById(id);

  if (!inserted) {
    throw new Error("No se pudo recuperar la actividad guardada.");
  }

  return { kind: "imported", activity: inserted };
}
