export type ActivitySport = "cycling" | "running" | "other";
export type ActivitySourceFormat = "fit" | "gpx" | "tcx" | "strava";

export type RoutePoint = {
  lat: number;
  lon: number;
  elevation?: number | null;
  timestamp?: string | null;
  speedMps?: number | null;
  power?: number | null;
  heartRate?: number | null;
  cadence?: number | null;
  temperatureC?: number | null;
};

export type ActivityRecord = {
  id: string;
  sourceFilename: string;
  sourceFormat: ActivitySourceFormat;
  sourceHash: string;
  title: string;
  sport: ActivitySport;
  subSport: string | null;
  startedAt: string;
  durationSeconds: number | null;
  elapsedSeconds: number | null;
  distanceMeters: number | null;
  elevationGainMeters: number | null;
  avgHeartRate: number | null;
  maxHeartRate: number | null;
  avgSpeedMps: number | null;
  maxSpeedMps: number | null;
  avgPower: number | null;
  maxPower: number | null;
  calories: number | null;
  routePoints: RoutePoint[];
  rawSummary: string | null;
  createdAt: string;
};

export type ImportedActivity = Omit<ActivityRecord, "id" | "createdAt">;

export type ImportResult =
  | { kind: "imported"; activity: ActivityRecord }
  | { kind: "duplicate"; activity: ActivityRecord };

export type StravaConnection = {
  athleteId: number;
  athleteName: string;
  scope: string;
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  lastSyncedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type StravaStatus = {
  configured: boolean;
  connected: boolean;
  athleteName: string | null;
  lastSyncedAt: string | null;
  scope: string | null;
  redirectUri: string;
};

export type ChallengeMetric = "distance" | "duration" | "elevation" | "sessions";

export type ChallengeRecord = {
  id: string;
  name: string;
  sport: ActivitySport | "all";
  metric: ChallengeMetric;
  targetValue: number;
  startDate: string;
  endDate: string;
  notes: string | null;
  createdAt: string;
};

export type ChallengeProgress = ChallengeRecord & {
  progressValue: number;
  progressRatio: number;
  completed: boolean;
  xpReward: number;
  xpEarned: number;
};

export type SavedRouteRecord = {
  id: string;
  name: string;
  sport: ActivitySport;
  notes: string | null;
  createdAt: string;
};

export type SavedRouteAttempt = {
  activityId: string;
  title: string;
  startedAt: string;
  durationSeconds: number | null;
  distanceMeters: number | null;
  sourceFormat: ActivitySourceFormat;
};

export type SavedRouteSummary = SavedRouteRecord & {
  attempts: SavedRouteAttempt[];
  bestDurationSeconds: number | null;
};

export type DistanceSeriesPoint = {
  label: string;
  valueKm: number;
};

export type DistanceAnalytics = {
  currentWeekKm: number;
  currentMonthKm: number;
  currentYearKm: number;
  weekSeries: DistanceSeriesPoint[];
  monthSeries: DistanceSeriesPoint[];
  yearSeries: DistanceSeriesPoint[];
};

export type PremiumInsights = {
  consistencyStreakDays: number;
  weekTrainingMinutes: number;
  previousWeekTrainingMinutes: number;
  loadDeltaRatio: number | null;
  projectedWeekKm: number;
  readinessLabel: "Alta" | "Media" | "Baja";
  readinessReason: string;
  weeklyXp: number;
  fitnessLevel: "Bronce" | "Plata" | "Oro" | "Platino";
  nextLevelXp: number;
  progressToNextLevel: number;
};

export type LoadSeriesPoint = {
  label: string;
  ctl: number;
  atl: number;
  tsb: number;
};

export type ZoneDistribution = {
  zone: string;
  minutes: number;
  ratio: number;
};

export type PremiumCurvePoint = {
  label: string;
  value: number | null;
};

export type PremiumTrainingAnalytics = {
  currentCtl: number;
  currentAtl: number;
  currentTsb: number;
  weeklyLoad: number;
  monthlyLoad: number;
  loadSeries: LoadSeriesPoint[];
  heartRateZones: ZoneDistribution[];
  powerZones: ZoneDistribution[];
  speedZones: ZoneDistribution[];
  estimatedPowerCurve: PremiumCurvePoint[];
  estimatedSpeedCurve: PremiumCurvePoint[];
};

export type SegmentSummary = {
  segmentId: number;
  name: string;
  distanceMeters: number | null;
  elevationGainMeters: number | null;
  averageGrade: number | null;
  maxGrade: number | null;
  komTimeSeconds: number | null;
  komAthleteName: string | null;
  bestTimeSeconds: number | null;
  latestTimeSeconds: number | null;
  latestEffortAt: string | null;
  currentActivityBestTimeSeconds: number | null;
  currentActivityStartIndex: number | null;
  currentActivityEndIndex: number | null;
  attemptCount: number;
};

export type CustomSegmentAttempt = {
  activityId: string;
  activityTitle: string;
  startedAt: string;
  durationSeconds: number | null;
  distanceMeters: number | null;
  elevationGainMeters: number | null;
  startIndex: number | null;
  endIndex: number | null;
};

export type CustomSegmentSummary = {
  id: string;
  name: string;
  sport: ActivitySport;
  createdAt: string;
  attemptCount: number;
  bestDurationSeconds: number | null;
  latestDurationSeconds: number | null;
  latestStartedAt: string | null;
  attempts: CustomSegmentAttempt[];
};

export type GarminSegmentExport = {
  id: string;
  name: string;
  sport: ActivitySport;
  start: {
    lat: number;
    lon: number;
  };
  end: {
    lat: number;
    lon: number;
  };
  bestDurationSeconds: number | null;
  latestDurationSeconds: number | null;
  distanceMeters: number | null;
  elevationGainMeters: number | null;
};

export type ActivityPhoto = {
  id: string;
  activityId: string;
  imageUrl: string;
  caption: string | null;
  createdAt: string;
};

export type HabitLog = {
  date: string;
  completed: boolean;
};

export type HabitSummary = {
  id: string;
  name: string;
  color: string;
  streakDays: number;
  completionRate: number;
  logs: HabitLog[];
};
