"use client";

import { useMemo } from "react";

import styles from "./activity-streams-panel.module.css";
import type { ActivityRecord } from "@/lib/types";

type ActivityStreamsPanelProps = {
  activity: ActivityRecord;
};

type StreamSample = {
  index: number;
  elapsedSeconds: number;
  distanceKm: number;
  speedKmh: number | null;
  power: number | null;
  heartRate: number | null;
  cadence: number | null;
  temperatureC: number | null;
};

type PrimaryMetricKey = "power" | "heartRate" | "speedKmh";

type DetectedInterval = {
  startIndex: number;
  endIndex: number;
  durationSeconds: number;
  avgPower: number | null;
  avgHeartRate: number | null;
  avgSpeedKmh: number | null;
  recoverySecondsAfter: number | null;
};

type MetricConfig = {
  key: keyof Omit<StreamSample, "distanceKm">;
  label: string;
  unit: string;
  color: string;
  decimals: number;
  fallbackAvg: number | null;
  fallbackMax: number | null;
};

function isNumber(value: number | null | undefined): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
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

function downsample<T>(values: T[], maxPoints = 320): T[] {
  if (values.length <= maxPoints) {
    return values;
  }

  const step = (values.length - 1) / (maxPoints - 1);
  return Array.from({ length: maxPoints }, (_, index) => {
    const sourceIndex = Math.round(index * step);
    return values[sourceIndex];
  });
}

function toTimestamp(value: string | null | undefined): number | null {
  if (!value) {
    return null;
  }

  const time = new Date(value).getTime();
  return Number.isFinite(time) ? time : null;
}

function buildSamples(activity: ActivityRecord): StreamSample[] {
  if (activity.routePoints.length < 2) {
    return [];
  }

  const samples: StreamSample[] = [];
  let cumulativeKm = 0;
  const firstTimestamp = toTimestamp(activity.routePoints[0]?.timestamp);
  const estimatedDurationSeconds = activity.durationSeconds ?? 0;

  for (let index = 0; index < activity.routePoints.length; index += 1) {
    const point = activity.routePoints[index];
    let speedKmh: number | null = isNumber(point.speedMps) ? point.speedMps * 3.6 : null;
    const pointTimestamp = toTimestamp(point.timestamp);
    const elapsedSeconds =
      firstTimestamp !== null && pointTimestamp !== null
        ? Math.max((pointTimestamp - firstTimestamp) / 1000, 0)
        : estimatedDurationSeconds > 0
          ? (estimatedDurationSeconds * index) / Math.max(activity.routePoints.length - 1, 1)
          : index;

    if (index > 0) {
      const previous = activity.routePoints[index - 1];
      const segmentMeters = haversineMeters(
        { lat: previous.lat, lon: previous.lon },
        { lat: point.lat, lon: point.lon },
      );
      cumulativeKm += segmentMeters / 1000;

      if (!isNumber(point.speedMps)) {
        const previousTs = toTimestamp(previous.timestamp);
        const currentTs = toTimestamp(point.timestamp);
        const deltaSeconds =
          previousTs !== null && currentTs !== null ? (currentTs - previousTs) / 1000 : null;
        speedKmh =
          deltaSeconds !== null && deltaSeconds > 0
            ? (segmentMeters / deltaSeconds) * 3.6
            : null;
      }
    }

    samples.push({
      index,
      elapsedSeconds,
      distanceKm: cumulativeKm,
      speedKmh,
      power: isNumber(point.power) ? point.power : null,
      heartRate: isNumber(point.heartRate) ? point.heartRate : null,
      cadence: isNumber(point.cadence) ? point.cadence : null,
      temperatureC: isNumber(point.temperatureC) ? point.temperatureC : null,
    });
  }

  return downsample(samples);
}

function formatValue(value: number | null, decimals: number): string {
  if (!isNumber(value)) {
    return "--";
  }

  return new Intl.NumberFormat("es-ES", {
    minimumFractionDigits: decimals > 0 ? decimals : 0,
    maximumFractionDigits: decimals,
  }).format(value);
}

function formatDistanceTick(km: number): string {
  return `${new Intl.NumberFormat("es-ES", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(km)} km`;
}

function buildTicks(maxDistanceKm: number): number[] {
  if (maxDistanceKm <= 0) {
    return [0];
  }

  const base = Math.min(12, Math.max(4, Math.ceil(maxDistanceKm)));
  return Array.from({ length: base + 1 }, (_, index) => (maxDistanceKm / base) * index);
}

function sum(values: number[]): number {
  return values.reduce((acc, value) => acc + value, 0);
}

function median(values: number[]): number | null {
  if (values.length === 0) {
    return null;
  }

  const ordered = [...values].sort((left, right) => left - right);
  const middle = Math.floor(ordered.length / 2);

  if (ordered.length % 2 === 1) {
    return ordered[middle];
  }

  return (ordered[middle - 1] + ordered[middle]) / 2;
}

function averageNullable(values: Array<number | null>): number | null {
  const valid = values.filter((value): value is number => isNumber(value));
  if (valid.length === 0) {
    return null;
  }

  return sum(valid) / valid.length;
}

function metricSeries(samples: StreamSample[], key: PrimaryMetricKey): Array<number | null> {
  return samples.map((sample) => sample[key]);
}

function choosePrimaryMetric(samples: StreamSample[]): PrimaryMetricKey {
  const powerCount = metricSeries(samples, "power").filter((value): value is number => isNumber(value)).length;
  if (powerCount >= 25) {
    return "power";
  }

  const hrCount = metricSeries(samples, "heartRate").filter((value): value is number => isNumber(value)).length;
  if (hrCount >= 25) {
    return "heartRate";
  }

  return "speedKmh";
}

function detectIntervals(
  samples: StreamSample[],
  metricKey: PrimaryMetricKey,
): { intervals: DetectedInterval[]; baseline: number | null } {
  const values = metricSeries(samples, metricKey);
  const validValues = values.filter((value): value is number => isNumber(value));

  if (samples.length < 20 || validValues.length < 12) {
    return { intervals: [], baseline: null };
  }

  const baseline = median(validValues);
  if (!isNumber(baseline)) {
    return { intervals: [], baseline: null };
  }

  const highThreshold =
    metricKey === "heartRate" ? baseline + 7 : baseline * 1.18;
  const minDurationSeconds = metricKey === "heartRate" ? 150 : 120;

  const rawIntervals: Array<{ start: number; end: number }> = [];
  let start: number | null = null;
  let gapCount = 0;

  for (let index = 0; index < values.length; index += 1) {
    const value = values[index];
    const isWork = isNumber(value) && value >= highThreshold;

    if (isWork) {
      if (start === null) {
        start = index;
      }
      gapCount = 0;
      continue;
    }

    if (start !== null) {
      gapCount += 1;
      if (gapCount > 2) {
        rawIntervals.push({ start, end: Math.max(start, index - gapCount) });
        start = null;
        gapCount = 0;
      }
    }
  }

  if (start !== null) {
    rawIntervals.push({ start, end: values.length - 1 });
  }

  const intervals = rawIntervals
    .map((item) => {
      const startSample = samples[item.start];
      const endSample = samples[item.end];
      const durationSeconds = Math.max(endSample.elapsedSeconds - startSample.elapsedSeconds, 0);

      if (durationSeconds < minDurationSeconds) {
        return null;
      }

      const subset = samples.slice(item.start, item.end + 1);

      const interval: DetectedInterval = {
        startIndex: item.start,
        endIndex: item.end,
        durationSeconds,
        avgPower: averageNullable(subset.map((sample) => sample.power)),
        avgHeartRate: averageNullable(subset.map((sample) => sample.heartRate)),
        avgSpeedKmh: averageNullable(subset.map((sample) => sample.speedKmh)),
        recoverySecondsAfter: null,
      };

      return interval;
    })
    .filter((item): item is DetectedInterval => item !== null);

  for (let index = 0; index < intervals.length - 1; index += 1) {
    const current = intervals[index];
    const next = intervals[index + 1];
    const currentEnd = samples[current.endIndex]?.elapsedSeconds ?? 0;
    const nextStart = samples[next.startIndex]?.elapsedSeconds ?? 0;
    current.recoverySecondsAfter = Math.max(nextStart - currentEnd, 0);
  }

  return { intervals, baseline };
}

function formatDurationShort(seconds: number): string {
  const totalSeconds = Math.round(seconds);
  const minutes = Math.floor(totalSeconds / 60);
  const remainingSeconds = totalSeconds % 60;
  return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`;
}

function calculateIntervalQuality(
  intervals: DetectedInterval[],
  baseline: number | null,
  primaryMetric: PrimaryMetricKey,
): { score: number; label: string; detail: string } {
  if (intervals.length === 0 || !isNumber(baseline)) {
    return {
      score: 0,
      label: "Sin bloques",
      detail: "No se detectaron intervalos estructurados.",
    };
  }

  const durations = intervals.map((interval) => interval.durationSeconds);
  const meanDuration = sum(durations) / durations.length;
  const variance =
    sum(durations.map((duration) => (duration - meanDuration) ** 2)) / Math.max(durations.length, 1);
  const stdev = Math.sqrt(variance);
  const consistencyRatio = meanDuration > 0 ? 1 - stdev / meanDuration : 0;
  const consistencyScore = clamp(consistencyRatio, 0, 1) * 28;
  const countScore = clamp(intervals.length / 5, 0, 1) * 32;

  const workMetricValues = intervals
    .map((interval) =>
      primaryMetric === "power"
        ? interval.avgPower
        : primaryMetric === "heartRate"
          ? interval.avgHeartRate
          : interval.avgSpeedKmh,
    )
    .filter((value): value is number => isNumber(value));
  const workAverage =
    workMetricValues.length > 0 ? sum(workMetricValues) / workMetricValues.length : baseline;
  const intensityRatio = workAverage / Math.max(baseline, 1);
  const intensityScore = clamp((intensityRatio - 1) / 0.45, 0, 1) * 26;

  const recoveries = intervals
    .map((interval) => interval.recoverySecondsAfter)
    .filter((value): value is number => isNumber(value) && value > 0);
  const recoveryAverage =
    recoveries.length > 0 ? sum(recoveries) / recoveries.length : 0;
  const recoveryScore = clamp(recoveryAverage / Math.max(meanDuration, 1), 0, 1) * 14;

  const score = Math.round(countScore + consistencyScore + intensityScore + recoveryScore);

  if (score >= 80) {
    return { score, label: "Excelente", detail: "Sesión de intervalos muy bien estructurada." };
  }
  if (score >= 65) {
    return { score, label: "Buena", detail: "Buen trabajo de calidad, estructura sólida." };
  }
  if (score >= 45) {
    return { score, label: "Moderada", detail: "Calidad presente, pero con bloques poco homogéneos." };
  }

  return { score, label: "Suave", detail: "Poca carga estructurada de intervalos." };
}

type MetricRowProps = {
  metric: MetricConfig;
  samples: StreamSample[];
  maxDistanceKm: number;
};

function MetricRow({ metric, samples, maxDistanceKm }: MetricRowProps) {
  const rawValues = samples.map((sample) => sample[metric.key]);
  const validValues = rawValues.filter((value): value is number => isNumber(value));
  const fallbackAvg = metric.fallbackAvg;
  const fallbackMax = metric.fallbackMax;

  const avgValue =
    validValues.length > 0 ? sum(validValues) / validValues.length : fallbackAvg;
  const maxValue =
    validValues.length > 0 ? Math.max(...validValues) : fallbackMax ?? fallbackAvg;
  const currentValue = validValues.length > 0 ? validValues[validValues.length - 1] : null;

  const drawValues =
    validValues.length >= 2
      ? rawValues
      : isNumber(fallbackAvg)
        ? rawValues.map(() => fallbackAvg)
        : rawValues;
  const numericDrawValues = drawValues.filter((value): value is number => isNumber(value));

  const width = 980;
  const height = 100;
  const padding = { top: 8, right: 8, bottom: 14, left: 28 };
  const innerWidth = width - padding.left - padding.right;
  const innerHeight = height - padding.top - padding.bottom;

  const minDraw = numericDrawValues.length > 0 ? Math.min(...numericDrawValues) : 0;
  const maxDraw = numericDrawValues.length > 0 ? Math.max(...numericDrawValues) : 1;
  const range = Math.max(maxDraw - minDraw, 1);

  let path = "";
  let started = false;

  for (let index = 0; index < samples.length; index += 1) {
    const value = drawValues[index];
    if (!isNumber(value)) {
      started = false;
      continue;
    }

    const sample = samples[index];
    const ratio =
      maxDistanceKm > 0
        ? sample.distanceKm / maxDistanceKm
        : index / Math.max(samples.length - 1, 1);
    const x = padding.left + ratio * innerWidth;
    const y = padding.top + (1 - (value - minDraw) / range) * innerHeight;
    path += `${started ? " L" : "M"} ${x.toFixed(2)} ${y.toFixed(2)}`;
    started = true;
  }

  const avgY =
    isNumber(avgValue) && numericDrawValues.length > 0
      ? padding.top + (1 - (avgValue - minDraw) / range) * innerHeight
      : null;

  return (
    <div className={styles.row}>
      <div className={styles.left}>
        <strong className={styles.label}>{metric.label}</strong>
        <span className={styles.sub}>Máx. {formatValue(maxValue, metric.decimals)}</span>
        <span className={styles.sub}>Promedio {formatValue(avgValue, metric.decimals)}</span>
      </div>

      <div className={styles.chartCell}>
        <svg viewBox={`0 0 ${width} ${height}`} className={styles.chart} role="img" aria-label={metric.label}>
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
          <line
            x1={padding.left}
            y1={padding.top}
            x2={padding.left + innerWidth}
            y2={padding.top}
            className={styles.gridLine}
          />
          {avgY !== null ? (
            <line
              x1={padding.left}
              y1={avgY}
              x2={padding.left + innerWidth}
              y2={avgY}
              className={styles.avg}
              stroke={metric.color}
            />
          ) : null}
          {path.length > 0 ? <path d={path} className={styles.line} stroke={metric.color} /> : null}
          <text x={6} y={padding.top + 8} className={styles.yLabel}>
            {formatValue(maxDraw, metric.decimals)}
          </text>
          <text x={6} y={padding.top + innerHeight} className={styles.yLabel}>
            {formatValue(minDraw, metric.decimals)}
          </text>
        </svg>
      </div>

      <div className={styles.right}>
        <strong className={styles.value}>{formatValue(currentValue, metric.decimals)}</strong>
        <span className={styles.unit}>{metric.unit}</span>
      </div>
    </div>
  );
}

export function ActivityStreamsPanel({ activity }: ActivityStreamsPanelProps) {
  const samples = useMemo(() => buildSamples(activity), [activity]);
  const maxDistanceKm = samples[samples.length - 1]?.distanceKm ?? 0;
  const ticks = useMemo(() => buildTicks(maxDistanceKm), [maxDistanceKm]);
  const primaryMetric = useMemo(() => choosePrimaryMetric(samples), [samples]);
  const intervalDetection = useMemo(
    () => detectIntervals(samples, primaryMetric),
    [samples, primaryMetric],
  );
  const intervalQuality = useMemo(
    () =>
      calculateIntervalQuality(
        intervalDetection.intervals,
        intervalDetection.baseline,
        primaryMetric,
      ),
    [intervalDetection, primaryMetric],
  );

  const metrics: MetricConfig[] = [
    {
      key: "speedKmh",
      label: "Velocidad",
      unit: "km/h",
      color: "#38bdf8",
      decimals: 1,
      fallbackAvg: isNumber(activity.avgSpeedMps) ? activity.avgSpeedMps * 3.6 : null,
      fallbackMax: isNumber(activity.maxSpeedMps) ? activity.maxSpeedMps * 3.6 : null,
    },
    {
      key: "power",
      label: "Potencia",
      unit: "W",
      color: "#8b5cf6",
      decimals: 0,
      fallbackAvg: activity.avgPower,
      fallbackMax: activity.maxPower,
    },
    {
      key: "heartRate",
      label: "Ritmo cardiaco",
      unit: "ppm",
      color: "#f43f5e",
      decimals: 0,
      fallbackAvg: activity.avgHeartRate,
      fallbackMax: activity.maxHeartRate,
    },
    {
      key: "cadence",
      label: "Cadencia",
      unit: "rpm",
      color: "#e879f9",
      decimals: 0,
      fallbackAvg: null,
      fallbackMax: null,
    },
    {
      key: "temperatureC",
      label: "Temperatura",
      unit: "°C",
      color: "#c4b46a",
      decimals: 1,
      fallbackAvg: null,
      fallbackMax: null,
    },
  ];
  const primaryLabel =
    primaryMetric === "power"
      ? "potencia"
      : primaryMetric === "heartRate"
        ? "ritmo cardiaco"
        : "velocidad";
  const baselineText = isNumber(intervalDetection.baseline)
    ? formatValue(
        intervalDetection.baseline,
        primaryMetric === "speedKmh" ? 1 : 0,
      )
    : "--";

  if (samples.length < 2) {
    return (
      <section className={styles.panel}>
        <div className={styles.head}>
          <h2>Streams avanzados</h2>
          <p>Gráficas por series como en plataformas premium (velocidad, potencia, FC, cadencia y temperatura).</p>
        </div>
        <p className={styles.empty}>
          No hay suficientes puntos GPS para construir series temporales en este entreno.
        </p>
      </section>
    );
  }

  return (
    <section className={styles.panel}>
      <div className={styles.head}>
        <h2>Streams avanzados</h2>
        <p>Vista por series del entreno para analizar variaciones y picos.</p>
      </div>

      <div className={styles.ruler} aria-hidden>
        <div />
        <div className={styles.rulerTrack}>
          {ticks.map((tick) => (
            <span
              key={`tick-${tick.toFixed(2)}`}
              className={styles.rulerTick}
              style={{ left: `${(maxDistanceKm > 0 ? tick / maxDistanceKm : 0) * 100}%` }}
            >
              {formatDistanceTick(tick)}
            </span>
          ))}
        </div>
        <div />
      </div>

      {metrics.map((metric) => (
        <MetricRow
          key={metric.key}
          metric={metric}
          samples={samples}
          maxDistanceKm={maxDistanceKm}
        />
      ))}

      <article className={styles.intervalCard}>
        <div className={styles.intervalHead}>
          <div>
            <h3>Intervalos automáticos</h3>
            <p>
              Detección sobre {primaryLabel} con umbral dinámico. Baseline: {baselineText}
              {primaryMetric === "speedKmh" ? " km/h" : primaryMetric === "power" ? " W" : " ppm"}.
            </p>
          </div>
          <div className={styles.intervalScore}>
            <span>Quality score</span>
            <strong>{intervalQuality.score}</strong>
            <small>{intervalQuality.label}</small>
          </div>
        </div>
        <p className={styles.intervalDetail}>{intervalQuality.detail}</p>

        {intervalDetection.intervals.length === 0 ? (
          <p className={styles.empty}>
            No se detectaron bloques de intensidad claros en este entreno.
          </p>
        ) : (
          <div className={styles.intervalList}>
            {intervalDetection.intervals.slice(0, 10).map((interval, index) => (
              <div key={`interval-${interval.startIndex}-${interval.endIndex}`} className={styles.intervalItem}>
                <div className={styles.intervalItemHead}>
                  <strong>Bloque #{index + 1}</strong>
                  <span>{formatDurationShort(interval.durationSeconds)}</span>
                </div>
                <div className={styles.intervalMeta}>
                  <span>Pot: {formatValue(interval.avgPower, 0)} W</span>
                  <span>FC: {formatValue(interval.avgHeartRate, 0)} ppm</span>
                  <span>Vel: {formatValue(interval.avgSpeedKmh, 1)} km/h</span>
                  <span>
                    Rec: {isNumber(interval.recoverySecondsAfter) ? formatDurationShort(interval.recoverySecondsAfter) : "--"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </article>
    </section>
  );
}
