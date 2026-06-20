"use client";

import { useEffect, useState } from "react";

import styles from "./premium-training-panel.module.css";
import type { PremiumTrainingAnalytics, ZoneDistribution } from "@/lib/types";

type PremiumTrainingPanelProps = {
  analytics: PremiumTrainingAnalytics;
};

function formatLoad(value: number): string {
  return `${Math.round(value)} pts`;
}

function formatCurveValue(value: number | null, unit: string, decimals = 0): string {
  if (value === null) {
    return "--";
  }

  return `${new Intl.NumberFormat("es-ES", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value)} ${unit}`;
}

function formatMinutes(value: number): string {
  return `${Math.round(value)} min`;
}

function buildPath(
  values: number[],
  width: number,
  height: number,
  padding: { top: number; right: number; bottom: number; left: number },
  min: number,
  max: number,
): string {
  if (values.length === 0) {
    return "";
  }

  const innerWidth = width - padding.left - padding.right;
  const innerHeight = height - padding.top - padding.bottom;
  const range = Math.max(max - min, 1);

  return values
    .map((value, index) => {
      const x =
        padding.left + (index / Math.max(values.length - 1, 1)) * innerWidth;
      const y = padding.top + (1 - (value - min) / range) * innerHeight;
      return `${index === 0 ? "M" : "L"} ${x.toFixed(2)} ${y.toFixed(2)}`;
    })
    .join(" ");
}

function ZoneBars({ zones, animate }: { zones: ZoneDistribution[]; animate: boolean }) {
  return (
    <div className={styles.zones}>
      {zones.map((zone, index) => (
        <div key={zone.zone} className={styles.zoneRow}>
          <span className={styles.zoneLabel}>{zone.zone}</span>
          <div className={styles.zoneBar}>
            <div
              className={styles.zoneFill}
              style={{
                width: animate ? `${Math.round(zone.ratio * 100)}%` : "0%",
                transitionDelay: `${index * 80}ms`,
              }}
            />
          </div>
          <span className={styles.zoneValue}>{formatMinutes(zone.minutes)}</span>
        </div>
      ))}
    </div>
  );
}

export function PremiumTrainingPanel({ analytics }: PremiumTrainingPanelProps) {
  const [animate, setAnimate] = useState(false);
  const width = 760;
  const height = 230;
  const padding = { top: 18, right: 14, bottom: 24, left: 36 };
  const ctlSeries = analytics.loadSeries.map((point) => point.ctl);
  const atlSeries = analytics.loadSeries.map((point) => point.atl);
  const tsbSeries = analytics.loadSeries.map((point) => point.tsb);
  const allValues = [...ctlSeries, ...atlSeries, ...tsbSeries];
  const min = Math.min(...allValues, 0);
  const max = Math.max(...allValues, 1);

  const ctlPath = buildPath(ctlSeries, width, height, padding, min, max);
  const atlPath = buildPath(atlSeries, width, height, padding, min, max);
  const tsbPath = buildPath(tsbSeries, width, height, padding, min, max);
  const lastLabel = analytics.loadSeries[analytics.loadSeries.length - 1]?.label ?? "";

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      setAnimate(true);
    });
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <section className={styles.panel}>
      <div className={styles.head}>
        <div>
          <p className={styles.eyebrow}>Premium</p>
          <h2 className={styles.title}>Fitness, Fatigue y Form</h2>
        </div>
        <p className={styles.copy}>
          Modelo de carga de 42/7 días con zonas y curva de rendimiento basada en tus streams.
        </p>
      </div>

      <div className={styles.stats}>
        <article className={`${styles.stat} ${animate ? styles.statAnimated : ""}`} style={{ animationDelay: "20ms" }}>
          <span>CTL (fitness)</span>
          <strong>{formatLoad(analytics.currentCtl)}</strong>
        </article>
        <article className={`${styles.stat} ${animate ? styles.statAnimated : ""}`} style={{ animationDelay: "70ms" }}>
          <span>ATL (fatiga)</span>
          <strong>{formatLoad(analytics.currentAtl)}</strong>
        </article>
        <article className={`${styles.stat} ${animate ? styles.statAnimated : ""}`} style={{ animationDelay: "120ms" }}>
          <span>TSB (forma)</span>
          <strong>{formatLoad(analytics.currentTsb)}</strong>
        </article>
        <article className={`${styles.stat} ${animate ? styles.statAnimated : ""}`} style={{ animationDelay: "170ms" }}>
          <span>Carga semanal</span>
          <strong>{formatLoad(analytics.weeklyLoad)}</strong>
        </article>
        <article className={`${styles.stat} ${animate ? styles.statAnimated : ""}`} style={{ animationDelay: "220ms" }}>
          <span>Carga mensual</span>
          <strong>{formatLoad(analytics.monthlyLoad)}</strong>
        </article>
      </div>

      <div className={styles.grid}>
        <article className={styles.card}>
          <h3>Curva de carga (últimos 42 días)</h3>
          <div className={styles.chartWrap}>
            <svg viewBox={`0 0 ${width} ${height}`} className={styles.chart} role="img" aria-label="Curva de carga">
              <line
                x1={padding.left}
                y1={padding.top}
                x2={padding.left}
                y2={height - padding.bottom}
                className={styles.axis}
              />
              <line
                x1={padding.left}
                y1={height - padding.bottom}
                x2={width - padding.right}
                y2={height - padding.bottom}
                className={styles.axis}
              />
              <path d={ctlPath} className={`${styles.ctl} ${animate ? styles.lineReveal : ""}`} pathLength={1} />
              <path d={atlPath} className={`${styles.atl} ${animate ? styles.lineReveal : ""}`} pathLength={1} />
              <path d={tsbPath} className={`${styles.tsb} ${animate ? styles.lineReveal : ""}`} pathLength={1} />
              <text x={padding.left} y={height - 6} className={styles.label}>
                Inicio
              </text>
              <text x={width - 110} y={height - 6} className={styles.label}>
                {lastLabel}
              </text>
              <text x={6} y={padding.top + 6} className={styles.label}>
                {Math.round(max)}
              </text>
              <text x={6} y={height - padding.bottom} className={styles.label}>
                {Math.round(min)}
              </text>
            </svg>
          </div>
          <div className={styles.curves}>
            <div className={styles.curveRow}>
              <span className={styles.curveTitle}>Pwr</span>
              {analytics.estimatedPowerCurve.map((point) => (
                <span key={`pwr-${point.label}`} className={styles.curveChip}>
                  {point.label}: {formatCurveValue(point.value, "W")}
                </span>
              ))}
            </div>
            <div className={styles.curveRow}>
              <span className={styles.curveTitle}>Vel</span>
              {analytics.estimatedSpeedCurve.map((point) => (
                <span key={`spd-${point.label}`} className={styles.curveChip}>
                  {point.label}: {formatCurveValue(point.value, "km/h", 1)}
                </span>
              ))}
            </div>
          </div>
        </article>

        <article className={styles.card}>
          <h3>Zonas FC</h3>
          <ZoneBars zones={analytics.heartRateZones} animate={animate} />
          <h3>Zonas potencia</h3>
          <ZoneBars zones={analytics.powerZones} animate={animate} />
          <h3>Zonas velocidad</h3>
          <ZoneBars zones={analytics.speedZones} animate={animate} />
        </article>
      </div>
    </section>
  );
}
