"use client";

import { useEffect, useMemo, useState, useTransition } from "react";

import styles from "./habits-panel.module.css";
import {
  HABITS_UPDATED_EVENT,
  SOBRIETY_HABIT_ID,
  syncSobrietyFromHabit,
  syncSobrietyToHabitsApi,
} from "@/lib/sobriety-habit-sync";
import type { HabitSummary } from "@/lib/types";

type HabitsPanelProps = {
  habits: HabitSummary[];
};

const WEEK_DAYS = ["L", "M", "X", "J", "V", "S", "D"];
const MOTIVATIONAL_PHRASES = [
  "Hoy no necesitas hacerlo perfecto, solo hacerlo.",
  "La constancia de hoy es tu rendimiento de mañana.",
  "Pequeños hábitos, grandes resultados.",
  "Cuando no apetece, es cuando más cuenta.",
  "Disciplina > motivación. Sigue con el plan.",
  "Un día más cumplido, una versión mejor de ti.",
  "Tu yo futuro te va a agradecer este check.",
  "Cada repetición suma, cada paso también.",
  "No busques excusas, busca continuidad.",
  "Hoy toca construir, no negociar.",
];

const HABIT_SELECTED_KEY = "trainvic-habits-selected-id";
const HABIT_SELECTED_DATE_KEY = "trainvic-habits-selected-date";
const HABIT_SELECTED_MONTH_KEY = "trainvic-habits-selected-month";

function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function formatMonthTitle(date: Date): string {
  return new Intl.DateTimeFormat("es-ES", { month: "long", year: "numeric" }).format(date);
}

function buildMonthGrid(monthAnchor: Date): Date[] {
  const monthStart = new Date(monthAnchor.getFullYear(), monthAnchor.getMonth(), 1);
  const dayIndex = (monthStart.getDay() + 6) % 7;
  const gridStart = addDays(monthStart, -dayIndex);
  return Array.from({ length: 42 }, (_, index) => addDays(gridStart, index));
}

function getLongestStreak(logs: HabitSummary["logs"]): number {
  let best = 0;
  let current = 0;

  for (const log of logs) {
    if (log.completed) {
      current += 1;
      if (current > best) {
        best = current;
      }
    } else {
      current = 0;
    }
  }

  return best;
}

function getHabitIcon(habitName: string): string {
  const normalized = habitName.toLowerCase();
  if (normalized.includes("azúcar") || normalized.includes("azucar")) return "🍭";
  if (normalized.includes("alcohol")) return "🍷";
  if (normalized.includes("leer")) return "📚";
  if (normalized.includes("meditar")) return "🧘";
  if (normalized.includes("agua")) return "💧";
  if (normalized.includes("dormir")) return "🌙";
  if (normalized.includes("estirar")) return "🤸";
  if (normalized.includes("caminar")) return "🚶";
  return "✅";
}

function getDailyPhrase(dateKey: string, streakDays: number): string {
  if (streakDays >= 14) {
    return "Racha top: ya estás en modo imparable. Mantén el nivel.";
  }

  if (streakDays >= 7) {
    return "Una semana seguida ya no es suerte, es identidad.";
  }

  let hash = 0;
  for (const char of dateKey) {
    hash = (hash * 31 + char.charCodeAt(0)) % 1_000_003;
  }

  return MOTIVATIONAL_PHRASES[hash % MOTIVATIONAL_PHRASES.length];
}

function getAchievementBadges(streakDays: number, completionRate: number): string[] {
  const badges: string[] = [];

  if (streakDays >= 30) badges.push("Leyenda 30+");
  else if (streakDays >= 14) badges.push("Racha de acero");
  else if (streakDays >= 7) badges.push("Semana perfecta");

  if (completionRate >= 0.9) badges.push("Constancia élite");
  else if (completionRate >= 0.75) badges.push("Muy consistente");

  if (badges.length === 0) {
    badges.push("Construyendo hábito");
  }

  return badges;
}

export function HabitsPanel({ habits: initialHabits }: HabitsPanelProps) {
  const [habits, setHabits] = useState<HabitSummary[]>(initialHabits);
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState("Marca tus hábitos diarios y construye rachas.");
  const [selectedHabitId, setSelectedHabitId] = useState(() => {
    if (typeof window === "undefined") {
      return initialHabits[0]?.id ?? "";
    }
    const stored = window.localStorage.getItem(HABIT_SELECTED_KEY);
    return stored || initialHabits[0]?.id || "";
  });
  const [selectedDateKey, setSelectedDateKey] = useState(() => {
    if (typeof window === "undefined") {
      return toDateKey(new Date());
    }
    const stored = window.localStorage.getItem(HABIT_SELECTED_DATE_KEY);
    return stored && /^\d{4}-\d{2}-\d{2}$/.test(stored) ? stored : toDateKey(new Date());
  });
  const [monthAnchor, setMonthAnchor] = useState(() => {
    if (typeof window !== "undefined") {
      const stored = window.localStorage.getItem(HABIT_SELECTED_MONTH_KEY);
      if (stored && /^\d{4}-\d{2}$/.test(stored)) {
        const [year, month] = stored.split("-").map(Number);
        if (Number.isFinite(year) && Number.isFinite(month) && month >= 1 && month <= 12) {
          return new Date(year, month - 1, 1);
        }
      }
    }
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  useEffect(() => {
    let cancelled = false;

    async function refreshHabits() {
      try {
        const response = await fetch(`/api/habits?days=365&t=${Date.now()}`, {
          cache: "no-store",
        });
        const payload = (await response.json()) as { habits?: HabitSummary[] };
        if (!cancelled && response.ok && payload.habits) {
          setHabits(payload.habits);
        }
      } catch {
        // keep SSR data as fallback
      }
    }

    void syncSobrietyToHabitsApi().then(() => refreshHabits());
    void refreshHabits();
    const handleHabitsRefresh = () => {
      void refreshHabits();
    };
    window.addEventListener(HABITS_UPDATED_EVENT, handleHabitsRefresh);

    return () => {
      cancelled = true;
      window.removeEventListener(HABITS_UPDATED_EVENT, handleHabitsRefresh);
    };
  }, []);

  const effectiveSelectedHabitId =
    selectedHabitId && habits.some((habit) => habit.id === selectedHabitId)
      ? selectedHabitId
      : (habits[0]?.id ?? "");

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    if (effectiveSelectedHabitId) {
      window.localStorage.setItem(HABIT_SELECTED_KEY, effectiveSelectedHabitId);
    }
  }, [effectiveSelectedHabitId]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    window.localStorage.setItem(HABIT_SELECTED_DATE_KEY, selectedDateKey);
  }, [selectedDateKey]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    const monthKey = `${monthAnchor.getFullYear()}-${String(monthAnchor.getMonth() + 1).padStart(2, "0")}`;
    window.localStorage.setItem(HABIT_SELECTED_MONTH_KEY, monthKey);
  }, [monthAnchor]);

  const todayKey = toDateKey(new Date());
  const selectedDateLabel = new Intl.DateTimeFormat("es-ES", {
    weekday: "short",
    day: "2-digit",
    month: "short",
  }).format(new Date(`${selectedDateKey}T00:00:00`));
  const selectedHabit =
    habits.find((habit) => habit.id === effectiveSelectedHabitId) ?? habits[0] ?? null;

  const selectedLogMap = useMemo(() => {
    const map = new Map<string, boolean>();
    for (const log of selectedHabit?.logs ?? []) {
      map.set(log.date, log.completed);
    }
    return map;
  }, [selectedHabit]);

  const monthGrid = useMemo(() => buildMonthGrid(monthAnchor), [monthAnchor]);
  const monthLabel = formatMonthTitle(monthAnchor);
  const longestStreak = selectedHabit ? getLongestStreak(selectedHabit.logs) : 0;
  const sparkLogs = selectedHabit?.logs.slice(-28) ?? [];
  const dailyPhrase = getDailyPhrase(selectedDateKey, selectedHabit?.streakDays ?? 0);
  const selectedDayDone = habits.reduce(
    (sum, habit) =>
      sum + (habit.logs.find((log) => log.date === selectedDateKey)?.completed ? 1 : 0),
    0,
  );
  const selectedDayTotal = habits.length;
  const selectedDayRatio =
    selectedDayTotal > 0 ? selectedDayDone / selectedDayTotal : 0;
  const averageStreak =
    habits.length > 0
      ? Math.round(habits.reduce((sum, habit) => sum + habit.streakDays, 0) / habits.length)
      : 0;
  const topHabit =
    [...habits].sort((left, right) => right.completionRate - left.completionRate)[0] ?? null;
  const achievementBadges = getAchievementBadges(
    selectedHabit?.streakDays ?? 0,
    selectedHabit?.completionRate ?? 0,
  );

  function isFutureDay(dateKey: string): boolean {
    return dateKey > todayKey;
  }

  async function toggleDay(habitId: string, dateKey: string, nextCompleted: boolean) {
    if (isFutureDay(dateKey)) {
      setMessage("No se pueden marcar días futuros.");
      return;
    }

    setMessage("Guardando hábito...");

    try {
      const response = await fetch("/api/habits", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          habitId,
          date: dateKey,
          completed: nextCompleted,
        }),
      });

      const payload = (await response.json()) as { habits?: HabitSummary[]; error?: string };

      if (!response.ok || !payload.habits) {
        setMessage(payload.error ?? "No se pudo actualizar el hábito.");
        return;
      }

      startTransition(() => {
        setHabits(payload.habits ?? []);
      });
      if (habitId === SOBRIETY_HABIT_ID) {
        syncSobrietyFromHabit(dateKey, nextCompleted);
      }
      setMessage(
        nextCompleted
          ? `Hábito marcado para ${selectedDateLabel}.`
          : `Hábito desmarcado para ${selectedDateLabel}.`,
      );
    } catch {
      setMessage("Fallo al guardar el hábito.");
    }
  }

  async function bulkUpdateSelectedDay(completed: boolean) {
    if (isFutureDay(selectedDateKey)) {
      setMessage("No se pueden marcar días futuros.");
      return;
    }

    setMessage(completed ? "Marcando todos..." : "Limpiando día...");

    try {
      const updates = habits.map((habit) =>
        fetch("/api/habits", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            habitId: habit.id,
            date: selectedDateKey,
            completed,
          }),
        }).then(async (response) => {
          const payload = (await response.json()) as { habits?: HabitSummary[]; error?: string };
          if (!response.ok) {
            throw new Error(payload.error ?? "No se pudo actualizar hábitos.");
          }
          return payload.habits ?? [];
        }),
      );

      const responses = await Promise.all(updates);
      const latestHabits = responses[responses.length - 1];
      startTransition(() => {
        setHabits(latestHabits);
      });
      // Marcar todos incluye "Sin Alcohol" (dia sin beber); pero limpiar el dia
      // no debe registrar una recaida en el Reto.
      if (completed) {
        syncSobrietyFromHabit(selectedDateKey, true);
      }
      setMessage(
        completed
          ? `Todos los hábitos marcados para ${selectedDateLabel}.`
          : `Hábitos limpiados para ${selectedDateLabel}.`,
      );
    } catch {
      setMessage("No se pudo completar la acción masiva.");
    }
  }

  if (habits.length === 0) {
    return (
      <section className={styles.panel}>
        <h2>Hábitos</h2>
        <p>No hay hábitos configurados todavía.</p>
      </section>
    );
  }

  return (
    <section className={styles.panel}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>Disciplina diaria</p>
          <h2>Hábitos y rachas</h2>
          <p className={styles.selectedDate}>Día seleccionado: {selectedDateLabel}</p>
        </div>
        <p className={styles.message}>{isPending ? "Actualizando..." : message}</p>
      </header>

      <article className={styles.motivationCard}>
        <p className={styles.motivationLabel}>Frase del día</p>
        <p className={styles.motivationText}>{dailyPhrase}</p>
      </article>

      <section className={styles.kpiGrid}>
        <article className={styles.kpiCard}>
          <span>Score del día</span>
          <strong>
            {selectedDayDone}/{selectedDayTotal}
          </strong>
          <p>{Math.round(selectedDayRatio * 100)}% de hábitos completados</p>
        </article>
        <article className={styles.kpiCard}>
          <span>Racha media</span>
          <strong>{averageStreak} días</strong>
          <p>Promedio de continuidad entre todos tus hábitos</p>
        </article>
        <article className={styles.kpiCard}>
          <span>Hábito líder</span>
          <strong>{topHabit?.name ?? "Sin datos"}</strong>
          <p>
            {topHabit ? `${Math.round(topHabit.completionRate * 100)}% de constancia` : "Completa registros para verlo"}
          </p>
        </article>
      </section>

      <div className={styles.bulkActions}>
        <button
          type="button"
          className={styles.bulkPrimary}
          onClick={() => {
            void bulkUpdateSelectedDay(true);
          }}
          disabled={isFutureDay(selectedDateKey)}
        >
          Marcar todos en este día
        </button>
        <button
          type="button"
          className={styles.bulkGhost}
          onClick={() => {
            void bulkUpdateSelectedDay(false);
          }}
          disabled={isFutureDay(selectedDateKey)}
        >
          Limpiar día
        </button>
      </div>

      <section className={styles.habitGrid}>
        {habits.map((habit) => {
          const selectedCompleted =
            habit.logs.find((log) => log.date === selectedDateKey)?.completed ?? false;
          const isSelected = selectedHabit?.id === habit.id;

          return (
            <article
              key={habit.id}
              className={isSelected ? styles.habitCardActive : styles.habitCard}
              onClick={() => {
                setSelectedHabitId(habit.id);
              }}
            >
              <div className={styles.habitCardTop}>
                <p className={styles.habitName}>
                  <span>{getHabitIcon(habit.name)}</span>
                  {habit.name}
                </p>
                <label className={styles.toggle}>
                  <input
                    type="checkbox"
                    checked={selectedCompleted}
                    disabled={isFutureDay(selectedDateKey)}
                    onChange={(event) => {
                      event.stopPropagation();
                      void toggleDay(habit.id, selectedDateKey, event.target.checked);
                    }}
                  />
                  <span>{selectedDateKey === todayKey ? "Hoy" : "Día"}</span>
                </label>
              </div>

              <div className={styles.metrics}>
                <p>
                  <span>Racha</span>
                  <strong>{habit.streakDays} días</strong>
                </p>
                <p>
                  <span>Constancia</span>
                  <strong>{Math.round(habit.completionRate * 100)}%</strong>
                </p>
              </div>
              <div className={styles.progressTrack}>
                <div
                  className={styles.progressFill}
                  style={{
                    width: `${Math.max(4, habit.completionRate * 100)}%`,
                    background: `linear-gradient(90deg, ${habit.color}, rgba(248, 250, 252, 0.9))`,
                  }}
                />
              </div>
            </article>
          );
        })}
      </section>

      <section className={styles.bottomGrid}>
        <article className={styles.calendarCard}>
          <div className={styles.calendarHead}>
            <h3>Calendario de {selectedHabit?.name}</h3>
            <div className={styles.calendarNav}>
              <button
                type="button"
                className={styles.navButton}
                onClick={() => {
                  setMonthAnchor(
                    new Date(monthAnchor.getFullYear(), monthAnchor.getMonth() - 1, 1),
                  );
                }}
              >
                ←
              </button>
              <span>{monthLabel}</span>
              <button
                type="button"
                className={styles.navButton}
                onClick={() => {
                  setMonthAnchor(
                    new Date(monthAnchor.getFullYear(), monthAnchor.getMonth() + 1, 1),
                  );
                }}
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
              const key = toDateKey(date);
              const completed = selectedLogMap.get(key) === true;
              const outMonth = date.getMonth() !== monthAnchor.getMonth();
              const isToday = key === todayKey;
              const isSelectedDay = key === selectedDateKey;
              const isFuture = isFutureDay(key);

              return (
                <button
                  key={key}
                  type="button"
                  className={
                    isSelectedDay
                      ? styles.daySelected
                      : completed
                        ? styles.dayDone
                        : styles.dayCell
                  }
                  disabled={isFuture}
                  data-out={outMonth ? "1" : "0"}
                  data-today={isToday ? "1" : "0"}
                  data-future={isFuture ? "1" : "0"}
                  onClick={() => {
                    setSelectedDateKey(key);
                  }}
                >
                  <span>{date.getDate()}</span>
                </button>
              );
            })}
          </div>
        </article>

        <article className={styles.chartCard}>
          <h3>Racha y últimos 28 días</h3>
          <div className={styles.streakRow}>
            <div>
              <span>Racha actual</span>
              <strong>{selectedHabit?.streakDays ?? 0} días</strong>
            </div>
            <div>
              <span>Mejor racha</span>
              <strong>{longestStreak} días</strong>
            </div>
          </div>

          <div className={styles.sparkline} aria-label="Evolución de hábitos últimos 28 días">
            {sparkLogs.map((log) => (
              <span
                key={log.date}
                className={log.completed ? styles.sparkDone : styles.sparkMiss}
                title={`${log.date}: ${log.completed ? "cumplido" : "no cumplido"}`}
              />
            ))}
          </div>

          <p className={styles.legend}>
            <span className={styles.dotDone} /> Cumplido
            <span className={styles.dotMiss} /> No cumplido
          </p>

          <div className={styles.badges}>
            {achievementBadges.map((badge) => (
              <span key={badge} className={styles.badge}>
                {badge}
              </span>
            ))}
          </div>
        </article>
      </section>
    </section>
  );
}
