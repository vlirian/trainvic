"use client";

import { useEffect, useMemo, useState } from "react";

import styles from "./weight-control-panel.module.css";

const WEIGHT_STORAGE_KEY = "trainvic-weight-control-v1";
const WEEK_DAYS = ["L", "M", "X", "J", "V", "S", "D"];

type WeightEntry = {
  id: string;
  date: string;
  weightKg: number;
  bodyFatPct: number | null;
  waistCm: number | null;
  notes: string;
  createdAt: string;
};

type WeightStore = {
  entries: WeightEntry[];
  goalWeightKg: number | null;
  heightCm: number | null;
};

type WeightFormState = {
  date: string;
  weightKg: string;
  bodyFatPct: string;
  waistCm: string;
  notes: string;
};

const EMPTY_STORE: WeightStore = {
  entries: [],
  goalWeightKg: null,
  heightCm: null,
};

function toDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function buildMonthGrid(monthAnchor: Date): Date[] {
  const monthStart = new Date(monthAnchor.getFullYear(), monthAnchor.getMonth(), 1);
  const dayIndex = (monthStart.getDay() + 6) % 7;
  const gridStart = addDays(monthStart, -dayIndex);
  return Array.from({ length: 42 }, (_, index) => addDays(gridStart, index));
}

function formatMonthTitle(date: Date): string {
  return new Intl.DateTimeFormat("es-ES", { month: "long", year: "numeric" }).format(date);
}

function safeNumber(value: string): number | null {
  const normalized = value.replace(",", ".").trim();
  if (!normalized) {
    return null;
  }
  const numeric = Number(normalized);
  return Number.isFinite(numeric) ? numeric : null;
}

function readStore(): WeightStore {
  if (typeof window === "undefined") {
    return EMPTY_STORE;
  }

  try {
    const raw = window.localStorage.getItem(WEIGHT_STORAGE_KEY);
    if (!raw) {
      return EMPTY_STORE;
    }

    const parsed = JSON.parse(raw) as Partial<WeightStore>;
    const entries = Array.isArray(parsed.entries)
      ? parsed.entries
          .map((entry) => {
            if (!entry || typeof entry !== "object") {
              return null;
            }
            const candidate = entry as Partial<WeightEntry>;
            if (
              typeof candidate.id !== "string" ||
              typeof candidate.date !== "string" ||
              typeof candidate.weightKg !== "number"
            ) {
              return null;
            }

            return {
              id: candidate.id,
              date: candidate.date,
              weightKg: candidate.weightKg,
              bodyFatPct:
                typeof candidate.bodyFatPct === "number" ? candidate.bodyFatPct : null,
              waistCm: typeof candidate.waistCm === "number" ? candidate.waistCm : null,
              notes: typeof candidate.notes === "string" ? candidate.notes : "",
              createdAt:
                typeof candidate.createdAt === "string"
                  ? candidate.createdAt
                  : new Date().toISOString(),
            } satisfies WeightEntry;
          })
          .filter((entry): entry is WeightEntry => entry !== null)
      : [];

    return {
      entries,
      goalWeightKg: typeof parsed.goalWeightKg === "number" ? parsed.goalWeightKg : null,
      heightCm: typeof parsed.heightCm === "number" ? parsed.heightCm : null,
    };
  } catch {
    return EMPTY_STORE;
  }
}

function buildEmptyForm(date = toDateKey(new Date())): WeightFormState {
  return {
    date,
    weightKg: "",
    bodyFatPct: "",
    waistCm: "",
    notes: "",
  };
}

function entryToForm(entry: WeightEntry): WeightFormState {
  return {
    date: entry.date,
    weightKg: entry.weightKg.toFixed(1),
    bodyFatPct: entry.bodyFatPct?.toFixed(1) ?? "",
    waistCm: entry.waistCm?.toFixed(1) ?? "",
    notes: entry.notes,
  };
}

function formatDelta(value: number | null): string {
  if (value === null) {
    return "Sin referencia";
  }
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(1)} kg`;
}

function formatOptionalMetric(value: number | null, unit: string): string {
  return value === null ? "Sin dato" : `${value.toFixed(1)} ${unit}`;
}


function getDeltaFromDays(entriesAsc: WeightEntry[], days: number): number | null {
  if (entriesAsc.length < 2) {
    return null;
  }

  const latest = entriesAsc[entriesAsc.length - 1];
  if (!latest) {
    return null;
  }

  const latestDate = new Date(`${latest.date}T00:00:00`);
  const threshold = addDays(latestDate, -days);
  const candidates = entriesAsc.filter(
    (entry) => new Date(`${entry.date}T00:00:00`) >= threshold,
  );

  if (candidates.length < 2) {
    return null;
  }

  const baseline = candidates[0];
  return Number((latest.weightKg - baseline.weightKg).toFixed(1));
}

function getBmi(weightKg: number | null, heightCm: number | null): number | null {
  if (weightKg === null || heightCm === null || heightCm <= 0) {
    return null;
  }
  const heightMeters = heightCm / 100;
  return weightKg / (heightMeters * heightMeters);
}

function getGoalDelta(currentWeight: number | null, goalWeight: number | null): number | null {
  if (currentWeight === null || goalWeight === null) {
    return null;
  }
  return Number((currentWeight - goalWeight).toFixed(1));
}

export function WeightControlPanel() {
  const [store, setStore] = useState<WeightStore>(() => readStore());
  const [form, setForm] = useState<WeightFormState>(() => buildEmptyForm());
  const [selectedDate, setSelectedDate] = useState(() => toDateKey(new Date()));
  const [monthAnchor, setMonthAnchor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [message, setMessage] = useState(
    "Registra tu peso y visualiza tu tendencia de forma clara.",
  );
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    window.localStorage.setItem(WEIGHT_STORAGE_KEY, JSON.stringify(store));
  }, [store]);

  const entriesAsc = useMemo(
    () =>
      [...store.entries].sort((left, right) =>
        left.date === right.date
          ? left.createdAt.localeCompare(right.createdAt)
          : left.date.localeCompare(right.date),
      ),
    [store.entries],
  );
  const entriesDesc = useMemo(() => [...entriesAsc].reverse(), [entriesAsc]);
  const latestEntry = entriesAsc.at(-1) ?? null;
  const selectedEntry = useMemo(
    () => store.entries.find((entry) => entry.date === selectedDate) ?? null,
    [selectedDate, store.entries],
  );
  const monthGrid = useMemo(() => buildMonthGrid(monthAnchor), [monthAnchor]);
  const monthLabel = useMemo(() => formatMonthTitle(monthAnchor), [monthAnchor]);
  const recentEntries = entriesDesc.slice(0, 8);
  const chartEntries = entriesAsc.slice(-12);
  const chartValues = useMemo(() => chartEntries.map((entry) => entry.weightKg), [chartEntries]);

  const points = useMemo(() => {
    if (chartEntries.length < 2) return [];
    const min = Math.min(...chartValues);
    const max = Math.max(...chartValues);
    const range = Math.max(max - min, 1);

    return chartEntries.map((entry, index) => {
      const x = (index / Math.max(chartEntries.length - 1, 1)) * (420 - 12) + 6;
      const y = (1 - (entry.weightKg - min) / range) * (180 - 12) + 6;
      return {
        ...entry,
        x,
        y,
        index,
      };
    });
  }, [chartEntries, chartValues]);

  const chartPath = useMemo(() => {
    if (points.length < 2) return "";
    return points
      .map((pt, index) => `${index === 0 ? "M" : "L"} ${pt.x.toFixed(2)} ${pt.y.toFixed(2)}`)
      .join(" ");
  }, [points]);

  const chartArea = useMemo(() => {
    if (!chartPath || points.length < 2) return "";
    const lastX = (420 - 6).toFixed(2);
    const firstX = "6.00";
    const baseY = (180 - 6).toFixed(2);
    return `${chartPath} L ${lastX} ${baseY} L ${firstX} ${baseY} Z`;
  }, [chartPath, points]);

  const currentWeight = latestEntry?.weightKg ?? null;
  const delta7 = useMemo(() => getDeltaFromDays(entriesAsc, 7), [entriesAsc]);
  const delta30 = useMemo(() => getDeltaFromDays(entriesAsc, 30), [entriesAsc]);
  const goalDelta = getGoalDelta(currentWeight, store.goalWeightKg);
  const currentBmi = getBmi(currentWeight, store.heightCm);
  const goalBmi = getBmi(store.goalWeightKg, store.heightCm);
  const completionRate =
    entriesAsc.length === 0
      ? 0
      : Math.min(entriesAsc.length / 30, 1);

  const handleSvgMouseMove = (event: React.MouseEvent<SVGSVGElement>) => {
    if (points.length === 0) return;
    const svg = event.currentTarget;
    const rect = svg.getBoundingClientRect();

    const container = svg.closest(`.${styles.chartWrapContainer}`);
    if (!container) return;
    const containerRect = container.getBoundingClientRect();

    const clientX = event.clientX - containerRect.left;
    const clientY = event.clientY - containerRect.top;

    // Convert screen coordinates to viewBox coordinates (0 to 420)
    const viewBoxX = ((event.clientX - rect.left) / rect.width) * 420;

    let closestIndex = 0;
    let minDistance = Infinity;
    points.forEach((pt, index) => {
      const dist = Math.abs(pt.x - viewBoxX);
      if (dist < minDistance) {
        minDistance = dist;
        closestIndex = index;
      }
    });

    setHoveredIndex(closestIndex);
    setTooltipPos({ x: clientX, y: clientY });
  };

  const handleSvgMouseLeave = () => {
    setHoveredIndex(null);
    setTooltipPos(null);
  };

  const handleSvgClick = () => {
    if (hoveredIndex !== null && points[hoveredIndex]) {
      const clickedEntry = points[hoveredIndex];
      selectDate(clickedEntry.date);
      setMessage(`Seleccionado día ${clickedEntry.date} de la gráfica.`);
    }
  };

  function updateFormField<Key extends keyof WeightFormState>(key: Key, value: WeightFormState[Key]) {
    setForm((current) => ({
      ...current,
      [key]: value,
    }));
  }

  function selectDate(dateKey: string) {
    setSelectedDate(dateKey);
    const entry = store.entries.find((candidate) => candidate.date === dateKey) ?? null;
    setForm(entry ? entryToForm(entry) : buildEmptyForm(dateKey));
  }

  function saveWeightEntry() {
    const weightKg = safeNumber(form.weightKg);
    if (weightKg === null || weightKg < 25 || weightKg > 300) {
      setMessage("Introduce un peso válido en kg.");
      return;
    }

    const bodyFatPct = safeNumber(form.bodyFatPct);
    const waistCm = safeNumber(form.waistCm);
    const nextEntry: WeightEntry = {
      id: selectedEntry?.id ?? globalThis.crypto.randomUUID(),
      date: form.date,
      weightKg: Number(weightKg.toFixed(1)),
      bodyFatPct: bodyFatPct === null ? null : Number(bodyFatPct.toFixed(1)),
      waistCm: waistCm === null ? null : Number(waistCm.toFixed(1)),
      notes: form.notes.trim(),
      createdAt: selectedEntry?.createdAt ?? new Date().toISOString(),
    };

    setStore((current) => {
      const withoutDate = current.entries.filter((entry) => entry.date !== form.date);
      return {
        ...current,
        entries: [...withoutDate, nextEntry],
      };
    });
    setSelectedDate(form.date);
    setForm(entryToForm(nextEntry));
    setMonthAnchor(new Date(`${form.date}T00:00:00`));
    setMessage(`Peso guardado para ${form.date}.`);
  }

  function deleteSelectedEntry() {
    if (!selectedEntry) {
      setMessage("No hay registro en ese día para borrar.");
      return;
    }

    setStore((current) => ({
      ...current,
      entries: current.entries.filter((entry) => entry.id !== selectedEntry.id),
    }));
    setForm(buildEmptyForm(selectedDate));
    setMessage(`Registro eliminado del día ${selectedDate}.`);
  }

  function fillFromEntry(entry: WeightEntry) {
    setMonthAnchor(new Date(`${entry.date}T00:00:00`));
    selectDate(entry.date);
  }

  function updateGoalWeight(value: string) {
    const numeric = safeNumber(value);
    setStore((current) => ({
      ...current,
      goalWeightKg: numeric === null ? null : Number(numeric.toFixed(1)),
    }));
  }

  function updateHeight(value: string) {
    const numeric = safeNumber(value);
    setStore((current) => ({
      ...current,
      heightCm: numeric === null ? null : Number(numeric.toFixed(1)),
    }));
  }

  return (
    <section className={styles.panel}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>Control de peso</p>
          <h2>Seguimiento corporal con tendencia y objetivo</h2>
          <p className={styles.copy}>
            Registra peso, grasa corporal y cintura para ver tu evolución con una lectura más limpia
            y útil que una simple lista.
          </p>
        </div>

        <div className={styles.goalCard}>
          <h3>Objetivo corporal</h3>
          <label className={styles.inlineField}>
            <span>Peso objetivo (kg)</span>
            <input
              type="number"
              step="0.1"
              inputMode="decimal"
              value={store.goalWeightKg?.toString() ?? ""}
              onChange={(event) => updateGoalWeight(event.currentTarget.value)}
              placeholder="72.5"
            />
          </label>
          <label className={styles.inlineField}>
            <span>Altura (cm)</span>
            <input
              type="number"
              step="0.1"
              inputMode="decimal"
              value={store.heightCm?.toString() ?? ""}
              onChange={(event) => updateHeight(event.currentTarget.value)}
              placeholder="178"
            />
          </label>
          <p className={styles.goalHint}>
            Restan <strong>{goalDelta === null ? "Sin objetivo" : `${Math.abs(goalDelta).toFixed(1)} kg`}</strong>
            {goalDelta === null
              ? "."
              : goalDelta > 0
                ? " para llegar."
                : goalDelta < 0
                  ? " por debajo del objetivo."
                  : " exactos de objetivo."}
          </p>
        </div>
      </header>

      <section className={styles.kpiGrid}>
        <article className={styles.kpiCard}>
          <span>Peso actual</span>
          <strong>{currentWeight === null ? "Sin dato" : `${currentWeight.toFixed(1)} kg`}</strong>
          <p>{latestEntry ? `Último registro: ${latestEntry.date}` : "Añade tu primer registro."}</p>
        </article>
        <article className={styles.kpiCard}>
          <span>Cambio 7 días</span>
          <strong>{formatDelta(delta7)}</strong>
          <p>Lectura rápida de tendencia semanal.</p>
        </article>
        <article className={styles.kpiCard}>
          <span>Cambio 30 días</span>
          <strong>{formatDelta(delta30)}</strong>
          <p>Perfecto para controlar fases de definición o mantenimiento.</p>
        </article>
        <article className={styles.kpiCard}>
          <span>IMC actual</span>
          <strong>{currentBmi === null ? "Sin dato" : currentBmi.toFixed(1)}</strong>
          <p>{goalBmi === null ? "Añade altura y objetivo para comparar." : `IMC objetivo ${goalBmi.toFixed(1)}`}</p>
        </article>
      </section>

      <p className={styles.message}>{message}</p>

      <section className={styles.mainGrid}>
        <article className={styles.formCard}>
          <div className={styles.formHead}>
            <div>
              <p className={styles.cardEyebrow}>Registro diario</p>
              <h3>{selectedEntry ? "Editar registro" : "Nuevo registro"}</h3>
            </div>
            <div className={styles.formActions}>
              <button type="button" className={styles.primaryButton} onClick={saveWeightEntry}>
                Guardar peso
              </button>
              <button type="button" className={styles.dangerButton} onClick={deleteSelectedEntry}>
                Borrar día
              </button>
            </div>
          </div>

          <div className={styles.formGrid}>
            <label className={styles.field}>
              <span>Fecha</span>
              <input
                type="date"
                value={form.date}
                onChange={(event) => {
                  selectDate(event.currentTarget.value);
                }}
              />
            </label>
            <label className={styles.field}>
              <span>Peso (kg)</span>
              <input
                type="number"
                step="0.1"
                inputMode="decimal"
                value={form.weightKg}
                onChange={(event) => updateFormField("weightKg", event.currentTarget.value)}
                placeholder="74.8"
              />
            </label>
            <label className={styles.field}>
              <span>Grasa corporal %</span>
              <input
                type="number"
                step="0.1"
                inputMode="decimal"
                value={form.bodyFatPct}
                onChange={(event) => updateFormField("bodyFatPct", event.currentTarget.value)}
                placeholder="14.2"
              />
            </label>
            <label className={styles.field}>
              <span>Cintura (cm)</span>
              <input
                type="number"
                step="0.1"
                inputMode="decimal"
                value={form.waistCm}
                onChange={(event) => updateFormField("waistCm", event.currentTarget.value)}
                placeholder="82"
              />
            </label>
          </div>

          <label className={styles.field}>
            <span>Notas</span>
            <textarea
              rows={4}
              value={form.notes}
              onChange={(event) => updateFormField("notes", event.currentTarget.value)}
              placeholder="Sensaciones, retención, viaje, descarga, cambio de rutina..."
            />
          </label>
        </article>

        <article className={styles.chartCard}>
          <div className={styles.chartHead}>
            <div>
              <p className={styles.cardEyebrow}>Evolución</p>
              <h3>Curva de peso</h3>
            </div>
            <span className={styles.chartBadge}>
              {chartEntries.length} registro(s) · constancia {Math.round(completionRate * 100)}%
            </span>
          </div>

          {chartEntries.length >= 2 ? (
            <div className={styles.chartWrapContainer}>
              <div className={styles.chartWrap}>
                <svg
                  viewBox="0 0 420 180"
                  className={styles.chartSvg}
                  aria-label="Grafica de peso"
                  onMouseMove={handleSvgMouseMove}
                  onMouseLeave={handleSvgMouseLeave}
                  onClick={handleSvgClick}
                  style={{ cursor: "pointer" }}
                >
                  <defs>
                    <linearGradient id="weight-area" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="rgba(56, 189, 248, 0.36)" />
                      <stop offset="100%" stopColor="rgba(56, 189, 248, 0.03)" />
                    </linearGradient>
                  </defs>
                  <path d={chartArea} fill="url(#weight-area)" />
                  <path d={chartPath} className={styles.chartLine} />

                  {/* Vertical guide line tracking the closest point */}
                  {hoveredIndex !== null && points[hoveredIndex] && (
                    <line
                      x1={points[hoveredIndex].x}
                      y1={6}
                      x2={points[hoveredIndex].x}
                      y2={180 - 6}
                      className={styles.chartGuideLine}
                    />
                  )}

                  {/* Highlighted circles on the line for each data point */}
                  {points.map((pt, idx) => {
                    const isSelected = pt.date === selectedDate;
                    const isHovered = hoveredIndex === idx;
                    return (
                      <circle
                        key={pt.id}
                        cx={pt.x}
                        cy={pt.y}
                        r={isSelected ? 6.5 : isHovered ? 5.5 : 3.5}
                        className={`${styles.chartPoint} ${
                          isSelected ? styles.chartPointSelected : ""
                        } ${isHovered ? styles.chartPointHovered : ""}`}
                      />
                    );
                  })}
                </svg>
                <div className={styles.chartLabels}>
                  <span>{chartEntries[0]?.date ?? ""}</span>
                  <span>{chartEntries.at(-1)?.date ?? ""}</span>
                </div>
              </div>

              {/* Breathtaking floating tooltip snaps to cursor position */}
              {hoveredIndex !== null && tooltipPos && points[hoveredIndex] && (
                <div
                  className={styles.tooltip}
                  style={{
                    left: `${tooltipPos.x}px`,
                    top: `${tooltipPos.y - 12}px`,
                  }}
                >
                  <div className={styles.tooltipDate}>{points[hoveredIndex].date}</div>
                  <div className={styles.tooltipWeight}>
                    {points[hoveredIndex].weightKg.toFixed(1)} kg
                  </div>
                  {points[hoveredIndex].bodyFatPct !== null && (
                    <div className={styles.tooltipDetail}>
                      Grasa: {points[hoveredIndex].bodyFatPct!.toFixed(1)}%
                    </div>
                  )}
                  {points[hoveredIndex].waistCm !== null && (
                    <div className={styles.tooltipDetail}>
                      Cintura: {points[hoveredIndex].waistCm!.toFixed(1)} cm
                    </div>
                  )}
                  {points[hoveredIndex].notes && (
                    <div className={styles.tooltipNotes}>
                      {points[hoveredIndex].notes.length > 36
                        ? `${points[hoveredIndex].notes.slice(0, 34)}...`
                        : points[hoveredIndex].notes}
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className={styles.chartEmpty}>
              Necesitas al menos 2 registros para ver la curva de evolución.
            </div>
          )}

          <div className={styles.metricStrip}>
            <article>
              <span>Grasa actual</span>
              <strong>{formatOptionalMetric(latestEntry?.bodyFatPct ?? null, "%")}</strong>
            </article>
            <article>
              <span>Cintura actual</span>
              <strong>{formatOptionalMetric(latestEntry?.waistCm ?? null, "cm")}</strong>
            </article>
            <article>
              <span>Tendencia</span>
              <strong>
                {delta7 === null ? "Sin base" : delta7 <= 0 ? "Bajando / estable" : "Subiendo"}
              </strong>
            </article>
          </div>
        </article>
      </section>

      <section className={styles.bottomGrid}>
        <article className={styles.calendarCard}>
          <div className={styles.calendarHead}>
            <h3>Calendario corporal</h3>
            <div className={styles.calendarNav}>
              <button
                type="button"
                className={styles.navButton}
                onClick={() =>
                  setMonthAnchor((current) => new Date(current.getFullYear(), current.getMonth() - 1, 1))
                }
              >
                ←
              </button>
              <span>{monthLabel}</span>
              <button
                type="button"
                className={styles.navButton}
                onClick={() =>
                  setMonthAnchor((current) => new Date(current.getFullYear(), current.getMonth() + 1, 1))
                }
              >
                →
              </button>
            </div>
          </div>

          <div className={styles.weekDays}>
            {WEEK_DAYS.map((day) => (
              <span key={day}>{day}</span>
            ))}
          </div>

          <div className={styles.calendarGrid}>
            {monthGrid.map((date) => {
              const dateKey = toDateKey(date);
              const hasEntry = store.entries.some((entry) => entry.date === dateKey);
              const isSelected = dateKey === selectedDate;
              const isOut = date.getMonth() !== monthAnchor.getMonth();
              return (
                <button
                  key={dateKey}
                  type="button"
                  className={
                    isSelected
                      ? styles.daySelected
                      : hasEntry
                        ? styles.dayWithData
                        : styles.dayCell
                  }
                  data-out={isOut ? "1" : "0"}
                  onClick={() => selectDate(dateKey)}
                >
                  {date.getDate()}
                </button>
              );
            })}
          </div>
        </article>

        <article className={styles.historyCard}>
          <div className={styles.historyHead}>
            <h3>Historial reciente</h3>
            <span>{entriesAsc.length} registro(s)</span>
          </div>

          {recentEntries.length === 0 ? (
            <p className={styles.emptyState}>Todavía no hay pesos guardados.</p>
          ) : (
            <div className={styles.historyList}>
              {recentEntries.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  className={entry.date === selectedDate ? styles.historyItemActive : styles.historyItem}
                  onClick={() => fillFromEntry(entry)}
                >
                  <div>
                    <strong>{entry.date}</strong>
                    <small>{entry.notes || "Sin notas"}</small>
                  </div>
                  <div className={styles.historyMetrics}>
                    <span>{entry.weightKg.toFixed(1)} kg</span>
                    <small>
                      {entry.bodyFatPct !== null ? `${entry.bodyFatPct.toFixed(1)}% GC` : "Sin %GC"}
                    </small>
                  </div>
                </button>
              ))}
            </div>
          )}
        </article>
      </section>
    </section>
  );
}
