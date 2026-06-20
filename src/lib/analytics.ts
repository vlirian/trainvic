import type {
  ActivityRecord,
  DistanceAnalytics,
  DistanceSeriesPoint,
  PremiumCurvePoint,
  PremiumInsights,
  PremiumTrainingAnalytics,
  ZoneDistribution,
} from "@/lib/types";

const USER_TIME_ZONE = "Europe/Madrid";

function formatDateKey(date: Date, timeZone = USER_TIME_ZONE): string {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

  return formatter.format(date);
}

function toUtcDate(dateKey: string): Date {
  return new Date(`${dateKey}T00:00:00.000Z`);
}

function addDays(dateKey: string, days: number): string {
  const date = toUtcDate(dateKey);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function startOfWeek(dateKey: string): string {
  const date = toUtcDate(dateKey);
  const day = date.getUTCDay();
  const diff = day === 0 ? -6 : 1 - day;
  return addDays(dateKey, diff);
}

function startOfMonth(dateKey: string): string {
  return `${dateKey.slice(0, 7)}-01`;
}

function monthShortName(monthIndex: number): string {
  return ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"][
    monthIndex
  ];
}

type DailyBuckets = {
  distanceByDayKm: Map<string, number>;
  durationByDayMinutes: Map<string, number>;
  activeDays: Set<string>;
};

function buildDailyBuckets(activities: ActivityRecord[]): DailyBuckets {
  const distanceByDayKm = new Map<string, number>();
  const durationByDayMinutes = new Map<string, number>();
  const activeDays = new Set<string>();

  for (const activity of activities) {
    const dateKey = formatDateKey(new Date(activity.startedAt));
    activeDays.add(dateKey);
    distanceByDayKm.set(dateKey, (distanceByDayKm.get(dateKey) ?? 0) + (activity.distanceMeters ?? 0) / 1000);
    durationByDayMinutes.set(
      dateKey,
      (durationByDayMinutes.get(dateKey) ?? 0) + (activity.durationSeconds ?? 0) / 60,
    );
  }

  return { distanceByDayKm, durationByDayMinutes, activeDays };
}

function sumMapRange(map: Map<string, number>, startKey: string, endKey: string): number {
  let sum = 0;
  for (const [dateKey, value] of map.entries()) {
    if (dateKey >= startKey && dateKey <= endKey) {
      sum += value;
    }
  }
  return sum;
}

function calculateConsistencyStreak(activeDays: Set<string>, todayKey: string): number {
  let streak = 0;
  let cursor = todayKey;
  while (activeDays.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

function getReadiness(todayMinutes: number, yesterdayMinutes: number): {
  label: PremiumInsights["readinessLabel"];
  reason: string;
} {
  const last48h = todayMinutes + yesterdayMinutes;

  if (last48h >= 210) {
    return {
      label: "Baja",
      reason: "Alta carga en 48h. Mejor priorizar sesión suave y recuperación.",
    };
  }

  if (last48h >= 120) {
    return {
      label: "Media",
      reason: "Carga moderada reciente. Puedes entrenar con algo de intensidad controlada.",
    };
  }

  return {
    label: "Alta",
    reason: "Carga reciente baja. Buen día para sesión de calidad.",
  };
}

function getFitnessLevel(weeklyXp: number): {
  level: PremiumInsights["fitnessLevel"];
  nextLevelXp: number;
  progressToNextLevel: number;
} {
  if (weeklyXp < 250) {
    return {
      level: "Bronce",
      nextLevelXp: 250,
      progressToNextLevel: clamp(weeklyXp / 250, 0, 1),
    };
  }

  if (weeklyXp < 500) {
    return {
      level: "Plata",
      nextLevelXp: 500,
      progressToNextLevel: clamp((weeklyXp - 250) / 250, 0, 1),
    };
  }

  if (weeklyXp < 800) {
    return {
      level: "Oro",
      nextLevelXp: 800,
      progressToNextLevel: clamp((weeklyXp - 500) / 300, 0, 1),
    };
  }

  return {
    level: "Platino",
    nextLevelXp: 1000,
    progressToNextLevel: 1,
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function computeActivityLoad(activity: ActivityRecord): number {
  const durationHours = (activity.durationSeconds ?? 0) / 3600;

  if (durationHours <= 0) {
    return 0;
  }

  const hrFactor = activity.avgHeartRate ? activity.avgHeartRate / 150 : null;
  const powerFactor = activity.avgPower ? activity.avgPower / 180 : null;
  const speedFactor =
    activity.avgSpeedMps && activity.avgSpeedMps > 0 ? (activity.avgSpeedMps * 3.6) / 23 : null;
  const intensityBase =
    powerFactor ?? hrFactor ?? speedFactor ?? 0.95;
  const intensity = clamp(intensityBase, 0.55, 1.65);

  return durationHours * 100 * intensity;
}

function normaliseZones(minutesByZone: number[]): ZoneDistribution[] {
  const total = minutesByZone.reduce((sum, value) => sum + value, 0);

  return minutesByZone.map((minutes, index) => ({
    zone: `Z${index + 1}`,
    minutes,
    ratio: total > 0 ? minutes / total : 0,
  }));
}

function assignHeartRateZone(avgHeartRate: number, maxHeartRate: number): number {
  const ratio = avgHeartRate / Math.max(maxHeartRate, 1);

  if (ratio < 0.65) {
    return 0;
  }
  if (ratio < 0.75) {
    return 1;
  }
  if (ratio < 0.85) {
    return 2;
  }
  if (ratio < 0.93) {
    return 3;
  }
  return 4;
}

function assignPowerZone(avgPower: number, ftp = 220): number {
  const ratio = avgPower / Math.max(ftp, 1);

  if (ratio < 0.56) {
    return 0;
  }
  if (ratio < 0.76) {
    return 1;
  }
  if (ratio < 0.91) {
    return 2;
  }
  if (ratio < 1.06) {
    return 3;
  }
  return 4;
}

function assignSpeedZone(avgSpeedKmh: number): number {
  if (avgSpeedKmh < 10) {
    return 0;
  }
  if (avgSpeedKmh < 18) {
    return 1;
  }
  if (avgSpeedKmh < 26) {
    return 2;
  }
  if (avgSpeedKmh < 34) {
    return 3;
  }
  return 4;
}

function estimateFtpFromHistory(activities: ActivityRecord[]): number {
  const values = activities
    .map((activity) => activity.avgPower)
    .filter((value): value is number => typeof value === "number" && value > 0)
    .sort((left, right) => left - right);

  if (values.length === 0) {
    return 220;
  }

  const index = Math.floor((values.length - 1) * 0.75);
  const percentile75 = values[index];
  return clamp(percentile75 * 1.15, 170, 380);
}

function estimateCurveFallback(
  activities: ActivityRecord[],
  mode: "power" | "speed",
): PremiumCurvePoint[] {
  const windows = [
    { label: "5m", minutes: 5 },
    { label: "20m", minutes: 20 },
    { label: "60m", minutes: 60 },
  ];

  return windows.map((window) => {
    const candidates = activities.filter((activity) => {
      const durationMinutes = (activity.durationSeconds ?? 0) / 60;
      return durationMinutes >= window.minutes;
    });

    const value =
      mode === "power"
        ? candidates
            .map((activity) => activity.avgPower)
            .filter((item): item is number => typeof item === "number" && item > 0)
            .sort((left, right) => right - left)[0] ?? null
        : candidates
            .map((activity) => (activity.avgSpeedMps ? activity.avgSpeedMps * 3.6 : null))
            .filter((item): item is number => typeof item === "number" && item > 0)
            .sort((left, right) => right - left)[0] ?? null;

    return {
      label: window.label,
      value,
    };
  });
}

function bestWindowAverageFromSeries(
  values: Array<number | null>,
  windowPoints: number,
): number | null {
  if (windowPoints <= 0 || values.length < windowPoints) {
    return null;
  }

  const prefixSum = new Array<number>(values.length + 1).fill(0);
  const prefixCount = new Array<number>(values.length + 1).fill(0);

  for (let index = 0; index < values.length; index += 1) {
    const value = values[index];
    const numeric = typeof value === "number" && Number.isFinite(value) ? value : 0;
    const hasValue = typeof value === "number" && Number.isFinite(value) ? 1 : 0;
    prefixSum[index + 1] = prefixSum[index] + numeric;
    prefixCount[index + 1] = prefixCount[index] + hasValue;
  }

  let best: number | null = null;

  for (let start = 0; start + windowPoints <= values.length; start += 1) {
    const end = start + windowPoints;
    const sum = prefixSum[end] - prefixSum[start];
    const count = prefixCount[end] - prefixCount[start];

    if (count < windowPoints * 0.7) {
      continue;
    }

    const averageValue = sum / count;
    if (best === null || averageValue > best) {
      best = averageValue;
    }
  }

  return best;
}

function estimateCurveFromStreams(
  streamActivities: ActivityRecord[],
  fallbackActivities: ActivityRecord[],
  mode: "power" | "speed",
): PremiumCurvePoint[] {
  const windows = [
    { label: "5m", seconds: 5 * 60 },
    { label: "20m", seconds: 20 * 60 },
    { label: "60m", seconds: 60 * 60 },
  ];

  const fallback = estimateCurveFallback(fallbackActivities, mode);

  return windows.map((window, index) => {
    let best: number | null = null;

    for (const activity of streamActivities) {
      if (!activity.durationSeconds || activity.durationSeconds <= 0) {
        continue;
      }

      if (activity.routePoints.length < 4) {
        continue;
      }

      const secondsPerPoint = activity.durationSeconds / Math.max(activity.routePoints.length - 1, 1);
      if (secondsPerPoint <= 0) {
        continue;
      }

      const windowPoints = Math.max(2, Math.round(window.seconds / secondsPerPoint));
      const series = activity.routePoints.map((point) => {
        if (mode === "power") {
          return typeof point.power === "number" ? point.power : null;
        }

        if (typeof point.speedMps === "number") {
          return point.speedMps * 3.6;
        }

        return null;
      });

      const candidate = bestWindowAverageFromSeries(series, windowPoints);
      if (candidate !== null && (best === null || candidate > best)) {
        best = candidate;
      }
    }

    return {
      label: window.label,
      value: best ?? fallback[index]?.value ?? null,
    };
  });
}

export function getDistanceAnalytics(activities: ActivityRecord[]): DistanceAnalytics {
  const { distanceByDayKm } = buildDailyBuckets(activities);
  const todayKey = formatDateKey(new Date());
  const yearKey = todayKey.slice(0, 4);
  const monthKey = todayKey.slice(0, 7);
  const weekStartKey = startOfWeek(todayKey);
  const monthStartKey = startOfMonth(todayKey);

  const currentWeekKm = sumMapRange(distanceByDayKm, weekStartKey, todayKey);
  const currentMonthKm = sumMapRange(distanceByDayKm, monthStartKey, todayKey);
  const currentYearKm = sumMapRange(distanceByDayKm, `${yearKey}-01-01`, todayKey);

  const weekSeries: DistanceSeriesPoint[] = Array.from({ length: 7 }, (_, index) => {
    const dateKey = addDays(weekStartKey, index);
    const label = ["L", "M", "X", "J", "V", "S", "D"][index];
    return {
      label,
      valueKm: distanceByDayKm.get(dateKey) ?? 0,
    };
  });

  const dayOfMonth = Number(todayKey.slice(8, 10));
  const monthSeries: DistanceSeriesPoint[] = Array.from({ length: dayOfMonth }, (_, index) => {
    const dayNumber = index + 1;
    const dateKey = `${monthKey}-${String(dayNumber).padStart(2, "0")}`;
    return {
      label: String(dayNumber),
      valueKm: distanceByDayKm.get(dateKey) ?? 0,
    };
  });

  const yearSeries: DistanceSeriesPoint[] = Array.from({ length: 12 }, (_, index) => {
    const month = String(index + 1).padStart(2, "0");
    const monthPrefix = `${yearKey}-${month}`;
    let valueKm = 0;
    for (const [dateKey, dayDistanceKm] of distanceByDayKm.entries()) {
      if (dateKey.slice(0, 7) === monthPrefix) {
        valueKm += dayDistanceKm;
      }
    }

    return {
      label: monthShortName(index),
      valueKm,
    };
  });

  return {
    currentWeekKm,
    currentMonthKm,
    currentYearKm,
    weekSeries,
    monthSeries,
    yearSeries,
  };
}

export function getPremiumInsights(activities: ActivityRecord[]): PremiumInsights {
  const { distanceByDayKm, durationByDayMinutes, activeDays } = buildDailyBuckets(activities);
  const todayKey = formatDateKey(new Date());
  const weekStartKey = startOfWeek(todayKey);
  const previousWeekStartKey = addDays(weekStartKey, -7);
  const previousWeekEndKey = addDays(weekStartKey, -1);
  const todayMinutes = durationByDayMinutes.get(todayKey) ?? 0;
  const yesterdayMinutes = durationByDayMinutes.get(addDays(todayKey, -1)) ?? 0;
  const currentWeekKm = sumMapRange(distanceByDayKm, weekStartKey, todayKey);
  const dayOfWeek = ((new Date().getDay() + 6) % 7) + 1;
  const projectedWeekKm = (currentWeekKm / dayOfWeek) * 7;
  const weekTrainingMinutes = sumMapRange(durationByDayMinutes, weekStartKey, todayKey);
  const previousWeekTrainingMinutes = sumMapRange(
    durationByDayMinutes,
    previousWeekStartKey,
    previousWeekEndKey,
  );
  const loadDeltaRatio =
    previousWeekTrainingMinutes > 0
      ? (weekTrainingMinutes - previousWeekTrainingMinutes) / previousWeekTrainingMinutes
      : null;
  const readiness = getReadiness(todayMinutes, yesterdayMinutes);
  const consistencyStreakDays = calculateConsistencyStreak(activeDays, todayKey);
  const weeklyXpBase = Math.round(weekTrainingMinutes * 0.55 + currentWeekKm * 7.5);
  const streakBonus = Math.min(140, consistencyStreakDays * 8);
  const readinessBonus =
    readiness.label === "Alta" ? 36 : readiness.label === "Media" ? 18 : 6;
  const weeklyXp = Math.max(0, weeklyXpBase + streakBonus + readinessBonus);
  const fitnessLevel = getFitnessLevel(weeklyXp);

  return {
    consistencyStreakDays,
    weekTrainingMinutes,
    previousWeekTrainingMinutes,
    loadDeltaRatio,
    projectedWeekKm,
    readinessLabel: readiness.label,
    readinessReason: readiness.reason,
    weeklyXp,
    fitnessLevel: fitnessLevel.level,
    nextLevelXp: fitnessLevel.nextLevelXp,
    progressToNextLevel: fitnessLevel.progressToNextLevel,
  };
}

export function getPremiumTrainingAnalytics(
  activities: ActivityRecord[],
  streamActivities: ActivityRecord[] = activities,
): PremiumTrainingAnalytics {
  const todayKey = formatDateKey(new Date());
  const weekStartKey = startOfWeek(todayKey);
  const monthStartKey = startOfMonth(todayKey);
  const windowStartKey = addDays(todayKey, -89);

  const dailyLoad = new Map<string, number>();
  const hrZoneMinutes = [0, 0, 0, 0, 0];
  const powerZoneMinutes = [0, 0, 0, 0, 0];
  const speedZoneMinutes = [0, 0, 0, 0, 0];
  const estimatedFtp = estimateFtpFromHistory(activities);

  for (const activity of activities) {
    const dateKey = formatDateKey(new Date(activity.startedAt));
    const load = computeActivityLoad(activity);
    dailyLoad.set(dateKey, (dailyLoad.get(dateKey) ?? 0) + load);

  }

  for (const activity of streamActivities) {
    const durationMinutes = (activity.durationSeconds ?? 0) / 60;
    if (durationMinutes <= 0) {
      continue;
    }

    const secondsPerPoint =
      activity.routePoints.length > 1
        ? (activity.durationSeconds ?? 0) / Math.max(activity.routePoints.length - 1, 1)
        : 0;
    const minutesPerPoint = secondsPerPoint > 0 ? secondsPerPoint / 60 : 0;
    let hasStreamDistribution = false;

    const heartSeries = activity.routePoints
      .map((point) => point.heartRate)
      .filter((value): value is number => typeof value === "number" && Number.isFinite(value));
    const maxReference =
      activity.maxHeartRate ??
      (heartSeries.length > 0 ? Math.max(...heartSeries) : null) ??
      190;

    if (minutesPerPoint > 0 && activity.routePoints.length > 1) {
      for (const point of activity.routePoints) {
        if (typeof point.heartRate === "number" && Number.isFinite(point.heartRate)) {
          const zone = assignHeartRateZone(point.heartRate, maxReference);
          hrZoneMinutes[zone] += minutesPerPoint;
          hasStreamDistribution = true;
        }

        if (typeof point.power === "number" && Number.isFinite(point.power)) {
          const zone = assignPowerZone(point.power, estimatedFtp);
          powerZoneMinutes[zone] += minutesPerPoint;
          hasStreamDistribution = true;
        }

        if (typeof point.speedMps === "number" && Number.isFinite(point.speedMps)) {
          const zone = assignSpeedZone(point.speedMps * 3.6);
          speedZoneMinutes[zone] += minutesPerPoint;
          hasStreamDistribution = true;
        }
      }
    }

    if (hasStreamDistribution) {
      continue;
    }

    if (activity.avgHeartRate) {
      const zone = assignHeartRateZone(activity.avgHeartRate, maxReference);
      hrZoneMinutes[zone] += durationMinutes;
    }

    if (activity.avgPower) {
      const zone = assignPowerZone(activity.avgPower, estimatedFtp);
      powerZoneMinutes[zone] += durationMinutes;
    }

    if (activity.avgSpeedMps) {
      const zone = assignSpeedZone(activity.avgSpeedMps * 3.6);
      speedZoneMinutes[zone] += durationMinutes;
    }
  }

  let ctl = 0;
  let atl = 0;
  const series: PremiumTrainingAnalytics["loadSeries"] = [];
  const alphaCtl = 1 / 42;
  const alphaAtl = 1 / 7;

  for (let offset = 0; offset <= 89; offset += 1) {
    const dateKey = addDays(windowStartKey, offset);
    const dayLoad = dailyLoad.get(dateKey) ?? 0;
    ctl += (dayLoad - ctl) * alphaCtl;
    atl += (dayLoad - atl) * alphaAtl;
    const tsb = ctl - atl;

    series.push({
      label: dateKey.slice(5),
      ctl,
      atl,
      tsb,
    });
  }

  const weeklyLoad = sumMapRange(dailyLoad, weekStartKey, todayKey);
  const monthlyLoad = sumMapRange(dailyLoad, monthStartKey, todayKey);

  return {
    currentCtl: ctl,
    currentAtl: atl,
    currentTsb: ctl - atl,
    weeklyLoad,
    monthlyLoad,
    loadSeries: series.slice(-42),
    heartRateZones: normaliseZones(hrZoneMinutes),
    powerZones: normaliseZones(powerZoneMinutes),
    speedZones: normaliseZones(speedZoneMinutes),
    estimatedPowerCurve: estimateCurveFromStreams(streamActivities, activities, "power"),
    estimatedSpeedCurve: estimateCurveFromStreams(streamActivities, activities, "speed"),
  };
}
