import type { ReactNode } from "react";

import styles from "./activity-insights.module.css";
import type { ActivityRecord } from "@/lib/types";
import {
  formatDistance,
  formatDuration,
  formatElevation,
  formatHeartRate,
  formatPower,
  formatSpeed,
  formatSport,
} from "@/lib/format";

type ActivityInsightsProps = {
  activity: ActivityRecord;
};

type MetricTile = {
  label: string;
  value: string;
  icon: ReactNode;
};

type InsightTile = {
  title: string;
  value: string;
  helper: string;
  icon: ReactNode;
};

function IconBase({ children }: { children: ReactNode }) {
  return <span className={styles.iconBase}>{children}</span>;
}

function StrokeIcon({ path }: { path: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={path} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function formatCalories(value: number | null): string {
  if (value === null) {
    return "Sin dato";
  }

  return `${Math.round(value)} kcal`;
}

function formatNumber(value: number | null, suffix: string): string {
  if (value === null || !Number.isFinite(value)) {
    return "Sin dato";
  }

  return `${value.toFixed(1)} ${suffix}`;
}

function calculateLoadScore(activity: ActivityRecord): number | null {
  if (!activity.durationSeconds) {
    return null;
  }

  const hours = activity.durationSeconds / 3600;
  const hrFactor = activity.avgHeartRate ? activity.avgHeartRate / 140 : 0.9;
  const powerFactor = activity.avgPower ? activity.avgPower / 180 : hrFactor;
  return Math.max(0, Math.round(hours * 55 * powerFactor));
}

function calculateClimbRate(activity: ActivityRecord): number | null {
  if (!activity.durationSeconds || !activity.elevationGainMeters) {
    return null;
  }

  return (activity.elevationGainMeters / activity.durationSeconds) * 3600;
}

function calculateCardioEfficiency(activity: ActivityRecord): number | null {
  if (!activity.avgSpeedMps || !activity.avgHeartRate || activity.avgHeartRate <= 0) {
    return null;
  }

  return (activity.avgSpeedMps * 3.6) / (activity.avgHeartRate / 100);
}

function calculateEnergyDensity(activity: ActivityRecord): number | null {
  if (!activity.calories || !activity.distanceMeters || activity.distanceMeters <= 0) {
    return null;
  }

  return activity.calories / (activity.distanceMeters / 1000);
}

export function ActivityInsights({ activity }: ActivityInsightsProps) {
  const metrics: MetricTile[] = [
    {
      label: "Deporte",
      value: formatSport(activity.sport),
      icon: (
        <IconBase>
          <StrokeIcon path="M4 13h4l2 6 4-14 2 8h4" />
        </IconBase>
      ),
    },
    {
      label: "Distancia",
      value: formatDistance(activity.distanceMeters),
      icon: (
        <IconBase>
          <StrokeIcon path="M5 19l6-14 6 14m-9-6h6" />
        </IconBase>
      ),
    },
    {
      label: "Duración",
      value: formatDuration(activity.durationSeconds),
      icon: (
        <IconBase>
          <StrokeIcon path="M12 7v5l3 2m6-2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </IconBase>
      ),
    },
    {
      label: "Desnivel",
      value: formatElevation(activity.elevationGainMeters),
      icon: (
        <IconBase>
          <StrokeIcon path="M3 18l6-8 4 5 4-7 4 10" />
        </IconBase>
      ),
    },
    {
      label: "Calorías",
      value: formatCalories(activity.calories),
      icon: (
        <IconBase>
          <StrokeIcon path="M12 3s5 5 5 9a5 5 0 11-10 0c0-4 5-9 5-9z" />
        </IconBase>
      ),
    },
    {
      label: "Ritmo / Velocidad",
      value: formatSpeed(activity.avgSpeedMps, activity.sport),
      icon: (
        <IconBase>
          <StrokeIcon path="M5 16a7 7 0 1114 0m-7 0l3-3" />
        </IconBase>
      ),
    },
    {
      label: "FC media",
      value: formatHeartRate(activity.avgHeartRate),
      icon: (
        <IconBase>
          <StrokeIcon path="M4 12h3l2-3 3 6 2-3h6" />
        </IconBase>
      ),
    },
    {
      label: "FC máxima",
      value: formatHeartRate(activity.maxHeartRate),
      icon: (
        <IconBase>
          <StrokeIcon path="M4 12h3l2-3 3 6 2-3h6" />
        </IconBase>
      ),
    },
    {
      label: "Potencia media",
      value: formatPower(activity.avgPower),
      icon: (
        <IconBase>
          <StrokeIcon path="M13 2L6 14h5l-1 8 8-12h-5l0-8z" />
        </IconBase>
      ),
    },
    {
      label: "Potencia máxima",
      value: formatPower(activity.maxPower),
      icon: (
        <IconBase>
          <StrokeIcon path="M13 2L6 14h5l-1 8 8-12h-5l0-8z" />
        </IconBase>
      ),
    },
  ];

  const insights: InsightTile[] = [
    {
      title: "Carga de entrenamiento",
      value: formatNumber(calculateLoadScore(activity), "pts"),
      helper: "Estimación combinando duración e intensidad.",
      icon: (
        <IconBase>
          <StrokeIcon path="M4 19h16M7 16l2-4 3 2 4-6 1 2" />
        </IconBase>
      ),
    },
    {
      title: "Eficiencia cardio",
      value: formatNumber(calculateCardioEfficiency(activity), "idx"),
      helper: "Velocidad relativa para cada 100 ppm.",
      icon: (
        <IconBase>
          <StrokeIcon path="M4 17c2-5 5-9 8-10 3 1 6 5 8 10" />
        </IconBase>
      ),
    },
    {
      title: "Ritmo de subida",
      value: formatNumber(calculateClimbRate(activity), "m/h"),
      helper: "Metros ascendidos por hora.",
      icon: (
        <IconBase>
          <StrokeIcon path="M3 18l6-8 4 5 4-7 4 10" />
        </IconBase>
      ),
    },
    {
      title: "Densidad energética",
      value: formatNumber(calculateEnergyDensity(activity), "kcal/km"),
      helper: "Energía invertida por kilómetro.",
      icon: (
        <IconBase>
          <StrokeIcon path="M12 3s5 5 5 9a5 5 0 11-10 0c0-4 5-9 5-9z" />
        </IconBase>
      ),
    },
  ];

  return (
    <section className={styles.stack}>
      <article className={styles.card}>
        <div className={styles.cardHeader}>
          <h2>Resumen técnico</h2>
          <p>Datos limpios del entreno, listos para revisar sin JSON ni código.</p>
        </div>

        <div className={styles.metricGrid}>
          {metrics.map((tile) => (
            <div key={tile.label} className={styles.metricTile}>
              {tile.icon}
              <div>
                <span>{tile.label}</span>
                <strong>{tile.value}</strong>
              </div>
            </div>
          ))}
        </div>
      </article>

      <article className={styles.card}>
        <div className={styles.cardHeader}>
          <h2>Insights premium</h2>
          <p>Lecturas avanzadas inspiradas en analítica de rendimiento.</p>
        </div>

        <div className={styles.insightGrid}>
          {insights.map((insight) => (
            <div key={insight.title} className={styles.insightTile}>
              {insight.icon}
              <div>
                <span>{insight.title}</span>
                <strong>{insight.value}</strong>
                <small>{insight.helper}</small>
              </div>
            </div>
          ))}
        </div>
      </article>
    </section>
  );
}
