"use client";

import { useEffect, useState } from "react";

import styles from "./analytics-panel.module.css";
import type { DistanceAnalytics, DistanceSeriesPoint } from "@/lib/types";

type AnalyticsPanelProps = {
  analytics: DistanceAnalytics;
};

type ChartCardProps = {
  title: string;
  value: number;
  subtitle: string;
  series: DistanceSeriesPoint[];
  colorClass: string;
};

function formatKm(value: number): string {
  return `${value.toFixed(1)} km`;
}

function buildBarPath(series: DistanceSeriesPoint[], width: number, height: number) {
  if (series.length === 0) {
    return [];
  }

  const maxValue = Math.max(...series.map((point) => point.valueKm), 1);
  const gap = 8;
  const barWidth = Math.max(10, (width - gap * (series.length - 1)) / series.length);

  return series.map((point, index) => {
    const barHeight = (point.valueKm / maxValue) * (height - 26);
    const x = index * (barWidth + gap);
    const y = height - barHeight - 18;

    return {
      ...point,
      x,
      y,
      width: barWidth,
      height: barHeight,
    };
  });
}

function ChartCard({ title, value, subtitle, series, colorClass }: ChartCardProps) {
  const [animate, setAnimate] = useState(false);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number } | null>(null);
  const width = Math.max(320, series.length * 18);
  const height = 200;
  const bars = buildBarPath(series, width, height);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      setAnimate(true);
    });
    return () => cancelAnimationFrame(id);
  }, []);

  const handleMouseMove = (event: React.MouseEvent<SVGRectElement>, index: number) => {
    const container = event.currentTarget.closest(`.${styles.chartWrapContainer}`);
    if (container) {
      const rect = container.getBoundingClientRect();
      setTooltipPos({
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      });
      setHoveredIndex(index);
    }
  };

  const handleMouseLeave = () => {
    setHoveredIndex(null);
    setTooltipPos(null);
  };

  return (
    <article className={`${styles.card} ${animate ? styles.cardAnimated : ""}`}>
      <div className={styles.cardHeader}>
        <div>
          <p className={styles.cardTitle}>{title}</p>
          <strong>{formatKm(value)}</strong>
        </div>
        <span className={styles.cardSubtitle}>{subtitle}</span>
      </div>

      <div className={styles.chartWrapContainer}>
        <div className={styles.chartWrap}>
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className={styles.chart}
            role="img"
            aria-label={`Grafica de ${title}`}
          >
            {bars.map((bar, index) => {
              const isHovered = hoveredIndex === index;
              const isAnyHovered = hoveredIndex !== null;
              const barClass = `${styles.bar} ${styles[colorClass]} ${
                animate ? styles.barAnimated : ""
              } ${isAnyHovered && !isHovered ? styles.barDimmed : ""} ${
                isHovered ? styles.barHovered : ""
              }`;

              return (
                <g key={bar.label}>
                  <rect
                    x={bar.x}
                    y={bar.y}
                    width={bar.width}
                    height={bar.height}
                    rx="8"
                    className={barClass}
                    style={
                      {
                        "--bar-delay": `${Math.min(700, index * 55)}ms`,
                      } as Record<string, string>
                    }
                  />
                  <text
                    x={bar.x + bar.width / 2}
                    y={height - 4}
                    textAnchor="middle"
                    className={styles.chartLabel}
                  >
                    {bar.label}
                  </text>
                  {/* Transparent hover target rectangle for effortless tracking */}
                  <rect
                    x={bar.x - 4}
                    y={0}
                    width={bar.width + 8}
                    height={height - 18}
                    fill="transparent"
                    style={{ cursor: "pointer" }}
                    onMouseMove={(e) => handleMouseMove(e, index)}
                    onMouseLeave={handleMouseLeave}
                  />
                </g>
              );
            })}
          </svg>
        </div>
        {hoveredIndex !== null && tooltipPos && (
          <div
            className={styles.tooltip}
            style={{
              left: `${tooltipPos.x}px`,
              top: `${tooltipPos.y - 48}px`,
            }}
          >
            <div className={styles.tooltipLabel}>{series[hoveredIndex].label}</div>
            <div className={styles.tooltipValue}>
              {series[hoveredIndex].valueKm.toFixed(1)} km
            </div>
          </div>
        )}
      </div>
    </article>
  );
}

export function AnalyticsPanel({ analytics }: AnalyticsPanelProps) {
  return (
    <section className={styles.panel}>
      <div className={styles.header}>
        <div>
          <p className={styles.eyebrow}>Analítica</p>
          <h2>Kilómetros en curso</h2>
        </div>
        <p className={styles.copy}>
          Resumen de la semana, el mes y el año actual con gráficas calculadas sobre todo tu histórico.
        </p>
      </div>

      <div className={styles.grid}>
        <ChartCard
          title="Semana actual"
          value={analytics.currentWeekKm}
          subtitle="Lunes a hoy"
          series={analytics.weekSeries}
          colorClass="teal"
        />
        <ChartCard
          title="Mes actual"
          value={analytics.currentMonthKm}
          subtitle="Día a día"
          series={analytics.monthSeries}
          colorClass="orange"
        />
        <ChartCard
          title="Año actual"
          value={analytics.currentYearKm}
          subtitle="Mes a mes"
          series={analytics.yearSeries}
          colorClass="blue"
        />
      </div>
    </section>
  );
}
