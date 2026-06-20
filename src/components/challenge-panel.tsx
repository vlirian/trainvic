"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import styles from "./challenge-panel.module.css";
import type { ChallengeProgress } from "@/lib/types";

type ChallengePanelProps = {
  challenges: ChallengeProgress[];
};

type ChallengeWindow = "weekly" | "custom";
type ChallengeSort = "priority" | "xp" | "deadline" | "progress";

function toInputDate(value: Date): string {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getCurrentWeekRange() {
  const now = new Date();
  const day = now.getDay();
  const diffToMonday = (day + 6) % 7;
  const monday = new Date(now);
  monday.setDate(now.getDate() - diffToMonday);
  monday.setHours(0, 0, 0, 0);

  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  sunday.setHours(23, 59, 59, 999);

  return {
    startDate: toInputDate(monday),
    endDate: toInputDate(sunday),
  };
}

function formatChallengeValue(metric: ChallengeProgress["metric"], value: number): string {
  if (metric === "distance") {
    return `${value.toFixed(1)} km`;
  }

  if (metric === "duration") {
    return `${value.toFixed(1)} h`;
  }

  if (metric === "elevation") {
    return `${Math.round(value)} m+`;
  }

  return `${Math.round(value)} sesiones`;
}

function formatMetricName(metric: ChallengeProgress["metric"]): string {
  if (metric === "distance") {
    return "km";
  }

  if (metric === "duration") {
    return "horas";
  }

  if (metric === "elevation") {
    return "desnivel";
  }

  return "sesiones";
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function toDate(value: string): Date {
  return new Date(`${value}T00:00:00`);
}

function daysBetweenInclusive(startDate: string, endDate: string): number {
  const start = toDate(startDate).getTime();
  const end = toDate(endDate).getTime();
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) {
    return 1;
  }
  return Math.floor((end - start) / (1000 * 60 * 60 * 24)) + 1;
}

function todayDateKey(): string {
  return toInputDate(new Date());
}

function formatSignedByMetric(metric: ChallengeProgress["metric"], value: number): string {
  const formatted =
    metric === "distance" || metric === "duration"
      ? Math.abs(value).toFixed(1)
      : Math.round(Math.abs(value)).toString();
  const unit =
    metric === "distance" ? "km" : metric === "duration" ? "h" : metric === "elevation" ? "m+" : "ses";
  const sign = value > 0 ? "+" : value < 0 ? "-" : "";
  return `${sign}${formatted} ${unit}`;
}

export function ChallengePanel({ challenges }: ChallengePanelProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isSaving, setIsSaving] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [sortMode, setSortMode] = useState<ChallengeSort>("priority");
  const [deletedIds, setDeletedIds] = useState<Record<string, boolean>>({});
  const [feedback, setFeedback] = useState(
    "Configura retos semanales de km, horas o desnivel y gana XP al completarlos.",
  );
  const weeklyRange = useMemo(() => getCurrentWeekRange(), []);
  const [windowType, setWindowType] = useState<ChallengeWindow>("weekly");
  const [startDate, setStartDate] = useState(weeklyRange.startDate);
  const [endDate, setEndDate] = useState(weeklyRange.endDate);

  const visibleChallenges = challenges.filter((challenge) => !deletedIds[challenge.id]);
  const enrichedChallenges = useMemo(() => {
    const today = todayDateKey();

    return visibleChallenges.map((challenge) => {
      const totalDays = daysBetweenInclusive(challenge.startDate, challenge.endDate);
      const elapsedDays = clamp(daysBetweenInclusive(challenge.startDate, today), 0, totalDays);
      const daysLeft = clamp(daysBetweenInclusive(today, challenge.endDate), 0, totalDays);
      const elapsedRatio = totalDays > 0 ? elapsedDays / totalDays : 0;
      const targetGap = Math.max(challenge.targetValue - challenge.progressValue, 0);
      const requiredPerDay = daysLeft > 0 ? targetGap / daysLeft : targetGap;
      const onTrack = challenge.progressRatio + 0.05 >= elapsedRatio || challenge.completed;
      const priorityScore =
        (1 - challenge.progressRatio) * 100 +
        (onTrack ? 0 : 20) +
        (daysLeft <= 3 ? 25 : 0);

      return {
        ...challenge,
        daysLeft,
        elapsedRatio,
        requiredPerDay,
        onTrack,
        priorityScore,
      };
    });
  }, [visibleChallenges]);

  const filteredChallenges = useMemo(() => {
    const query = searchText.trim().toLowerCase();
    const base = query
      ? enrichedChallenges.filter(
          (challenge) =>
            challenge.name.toLowerCase().includes(query) ||
            formatMetricName(challenge.metric).toLowerCase().includes(query),
        )
      : enrichedChallenges;

    return [...base].sort((left, right) => {
      if (sortMode === "xp") {
        return right.xpReward - left.xpReward;
      }
      if (sortMode === "deadline") {
        return left.daysLeft - right.daysLeft;
      }
      if (sortMode === "progress") {
        return right.progressRatio - left.progressRatio;
      }
      return right.priorityScore - left.priorityScore;
    });
  }, [enrichedChallenges, searchText, sortMode]);

  const totalXpEarned = enrichedChallenges.reduce((sum, challenge) => sum + challenge.xpEarned, 0);
  const totalXpPotential = enrichedChallenges.reduce((sum, challenge) => sum + challenge.xpReward, 0);
  const completedCount = enrichedChallenges.filter((challenge) => challenge.completed).length;
  const activeCount = enrichedChallenges.filter((challenge) => !challenge.completed).length;
  const onTrackCount = enrichedChallenges.filter((challenge) => challenge.onTrack || challenge.completed).length;
  const atRiskCount = Math.max(activeCount - (onTrackCount - completedCount), 0);

  async function handleCreate(formData: FormData) {
    setIsSaving(true);
    setFeedback("Guardando reto...");

    try {
      const response = await fetch("/api/challenges", {
        method: "POST",
        body: formData,
      });
      const payload = (await response.json()) as { error?: string };

      if (!response.ok) {
        setFeedback(payload.error ?? "No se pudo crear el reto.");
        return;
      }

      setFeedback("Reto creado. Si lo completas, sumaras XP automaticamente.");

      startTransition(() => {
        router.refresh();
      });
    } catch {
      setFeedback("Ha fallado la creacion del reto.");
    } finally {
      setIsSaving(false);
    }
  }

  async function createQuickChallenge(input: {
    name: string;
    sport: ChallengeProgress["sport"];
    metric: ChallengeProgress["metric"];
    targetValue: number;
    startDate: string;
    endDate: string;
    notes?: string;
  }) {
    const formData = new FormData();
    formData.set("name", input.name);
    formData.set("sport", input.sport);
    formData.set("metric", input.metric);
    formData.set("targetValue", String(input.targetValue));
    formData.set("startDate", input.startDate);
    formData.set("endDate", input.endDate);
    formData.set("notes", input.notes ?? "");
    await handleCreate(formData);
  }

  function applyWeeklyRange() {
    const nextRange = getCurrentWeekRange();
    setStartDate(nextRange.startDate);
    setEndDate(nextRange.endDate);
  }

  async function handleDelete(challengeId: string) {
    const accepted = window.confirm("Se borrara este reto. ¿Quieres continuar?");
    if (!accepted) {
      return;
    }

    setFeedback("Borrando reto...");

    try {
      const response = await fetch(`/api/challenges/${challengeId}`, {
        method: "DELETE",
      });
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;

      if (!response.ok) {
        setFeedback(payload?.error ?? "No se pudo borrar el reto.");
        return;
      }

      setDeletedIds((prev) => ({ ...prev, [challengeId]: true }));
      setFeedback("Reto borrado.");
      startTransition(() => {
        router.refresh();
      });
    } catch {
      setFeedback("Ha fallado el borrado del reto.");
    }
  }

  return (
    <section className={styles.panel}>
      <div className={styles.header}>
        <div>
          <p className={styles.eyebrow}>Retos + XP</p>
          <h2>Objetivos semanales con recompensa</h2>
        </div>
      </div>

      <div className={styles.summary}>
        <article>
          <span>XP ganado</span>
          <strong>{totalXpEarned} XP</strong>
        </article>
        <article>
          <span>XP potencial</span>
          <strong>{totalXpPotential} XP</strong>
        </article>
        <article>
          <span>Retos completados</span>
          <strong>
            {completedCount}/{enrichedChallenges.length || 0}
          </strong>
        </article>
        <article>
          <span>En tiempo</span>
          <strong>
            {onTrackCount}/{enrichedChallenges.length || 0}
          </strong>
        </article>
        <article>
          <span>En riesgo</span>
          <strong>{atRiskCount}</strong>
        </article>
      </div>

      <div className={styles.quickPresets}>
        <p>Atajos premium</p>
        <div className={styles.quickActions}>
          <button
            type="button"
            className={styles.quickButton}
            onClick={() => {
              const range = getCurrentWeekRange();
              void createQuickChallenge({
                name: "Sprint semanal 120 km",
                sport: "cycling",
                metric: "distance",
                targetValue: 120,
                startDate: range.startDate,
                endDate: range.endDate,
                notes: "Bloque de volumen con recompensa alta.",
              });
            }}
          >
            🚴 120 km bici
          </button>
          <button
            type="button"
            className={styles.quickButton}
            onClick={() => {
              const range = getCurrentWeekRange();
              void createQuickChallenge({
                name: "Reto desnivel 1500 m+",
                sport: "all",
                metric: "elevation",
                targetValue: 1500,
                startDate: range.startDate,
                endDate: range.endDate,
                notes: "Acumular desnivel en sesiones de calidad.",
              });
            }}
          >
            ⛰️ 1500 m+
          </button>
          <button
            type="button"
            className={styles.quickButton}
            onClick={() => {
              const range = getCurrentWeekRange();
              void createQuickChallenge({
                name: "Consistencia 6 sesiones",
                sport: "all",
                metric: "sessions",
                targetValue: 6,
                startDate: range.startDate,
                endDate: range.endDate,
                notes: "Enfocado en regularidad semanal.",
              });
            }}
          >
            🔥 6 sesiones
          </button>
        </div>
      </div>

      <div className={styles.filters}>
        <input
          type="search"
          value={searchText}
          onChange={(event) => setSearchText(event.target.value)}
          placeholder="Buscar reto..."
          className={styles.searchInput}
        />
        <select
          className={styles.sortSelect}
          value={sortMode}
          onChange={(event) => setSortMode(event.target.value as ChallengeSort)}
        >
          <option value="priority">Prioridad premium</option>
          <option value="xp">Mayor XP</option>
          <option value="deadline">Más urgentes</option>
          <option value="progress">Más avanzados</option>
        </select>
      </div>

      <form
        className={styles.form}
        action={(formData) => {
          void handleCreate(formData);
        }}
      >
        <input
          name="name"
          type="text"
          defaultValue="Reto semanal"
          placeholder="Ej. Reto semana 15"
          className={styles.input}
        />
        <div className={styles.grid}>
          <select name="sport" className={styles.input} defaultValue="all">
            <option value="all">Todos los deportes</option>
            <option value="cycling">Bici</option>
            <option value="running">Running</option>
            <option value="other">Otros</option>
          </select>
          <select name="metric" className={styles.input} defaultValue="distance">
            <option value="distance">Distancia (km)</option>
            <option value="elevation">Desnivel (m+)</option>
            <option value="duration">Tiempo (horas)</option>
            <option value="sessions">Sesiones</option>
          </select>
          <input
            name="targetValue"
            type="number"
            min="1"
            step="0.1"
            placeholder="Objetivo"
            className={styles.input}
          />
        </div>

        <div className={styles.windowRow}>
          <label className={styles.radioRow}>
            <input
              type="radio"
              name="windowType"
              value="weekly"
              checked={windowType === "weekly"}
              onChange={() => {
                setWindowType("weekly");
                applyWeeklyRange();
              }}
            />
            <span>Semana actual</span>
          </label>
          <label className={styles.radioRow}>
            <input
              type="radio"
              name="windowType"
              value="custom"
              checked={windowType === "custom"}
              onChange={() => {
                setWindowType("custom");
              }}
            />
            <span>Rango personalizado</span>
          </label>
          <button
            type="button"
            className={styles.ghostButton}
            onClick={applyWeeklyRange}
          >
            Usar semana actual
          </button>
        </div>

        <div className={styles.gridDates}>
          <input
            name="startDate"
            type="date"
            value={startDate}
            onChange={(event) => {
              setStartDate(event.target.value);
            }}
            className={styles.input}
            readOnly={windowType === "weekly"}
          />
          <input
            name="endDate"
            type="date"
            value={endDate}
            onChange={(event) => {
              setEndDate(event.target.value);
            }}
            className={styles.input}
            readOnly={windowType === "weekly"}
          />
        </div>

        <textarea
          name="notes"
          rows={3}
          placeholder="Notas opcionales"
          className={styles.textarea}
        />
        <button type="submit" className={styles.button} disabled={isSaving || isPending}>
          {isSaving || isPending ? "Guardando..." : "Crear reto con XP"}
        </button>
      </form>

      <p className={styles.feedback}>{feedback}</p>

      <div className={styles.cards}>
        {filteredChallenges.length === 0 ? (
          <div className={styles.empty}>
            <h3>Aun no tienes retos</h3>
            <p>Crea uno semanal para empezar a sumar XP y mantener consistencia.</p>
          </div>
        ) : (
          filteredChallenges.map((challenge) => (
            <article key={challenge.id} className={styles.card}>
              <div className={styles.cardHeader}>
                <div>
                  <h3>{challenge.name}</h3>
                  <p>
                    {challenge.startDate} → {challenge.endDate}
                  </p>
                </div>
                <span className={challenge.completed ? styles.done : styles.pending}>
                  {challenge.completed ? "Completado" : "En progreso"}
                </span>
              </div>

              <div className={styles.premiumBadges}>
                <span className={styles.badge}>
                  {challenge.onTrack || challenge.completed ? "En tiempo" : "En riesgo"}
                </span>
                <span className={styles.badge}>
                  {challenge.daysLeft > 0 ? `${challenge.daysLeft} día(s) restantes` : "Último día"}
                </span>
                <span className={styles.badge}>
                  Ritmo: {formatChallengeValue(challenge.metric, challenge.requiredPerDay)}/día
                </span>
              </div>

              <div className={styles.values}>
                <strong>
                  {formatChallengeValue(challenge.metric, challenge.progressValue)} /{" "}
                  {formatChallengeValue(challenge.metric, challenge.targetValue)}
                </strong>
                <span>
                  Objetivo semanal de {formatMetricName(challenge.metric)} en{" "}
                  {challenge.sport === "all"
                    ? "todos los deportes"
                    : challenge.sport === "cycling"
                      ? "bici"
                      : challenge.sport === "running"
                        ? "running"
                        : "otros deportes"}
                </span>
                <div className={styles.xpRow}>
                  <span>Recompensa: {challenge.xpReward} XP</span>
                  <strong>{challenge.xpEarned > 0 ? `+${challenge.xpEarned} XP` : "0 XP"}</strong>
                </div>
                <div className={styles.deltaRow}>
                  <span>
                    Gap: {formatSignedByMetric(challenge.metric, challenge.progressValue - challenge.targetValue)}
                  </span>
                  <span>Tiempo ideal: {Math.round(challenge.elapsedRatio * 100)}%</span>
                </div>
              </div>

              <div className={styles.progressTrack}>
                <div
                  className={styles.progressFill}
                  style={{ width: `${Math.max(challenge.progressRatio * 100, 4)}%` }}
                />
              </div>

              <div className={styles.cardActions}>
                <button
                  type="button"
                  className={styles.deleteButton}
                  disabled={isPending}
                  onClick={() => {
                    startTransition(() => {
                      void handleDelete(challenge.id);
                    });
                  }}
                >
                  {isPending ? "Procesando..." : "Borrar reto"}
                </button>
              </div>
            </article>
          ))
        )}
      </div>
    </section>
  );
}
