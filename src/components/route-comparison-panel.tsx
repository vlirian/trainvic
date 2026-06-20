"use client";

import Link from "next/link";
import { useDeferredValue, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { ElevationProfile } from "@/components/elevation-profile";
import { GarminExportPanel } from "@/components/garmin-export-panel";
import styles from "./route-comparison-panel.module.css";
import { formatDate, formatDistance, formatDuration, formatSourceFormat, formatSport } from "@/lib/format";
import { addImportedWorkoutToPlan, toDateKey } from "@/lib/plan-bridge";
import type { ActivityRecord, RoutePoint, SavedRouteSummary } from "@/lib/types";

type RouteComparisonPanelProps = {
  activities: ActivityRecord[];
  routes: SavedRouteSummary[];
};

type RouteProfileState = {
  status: "idle" | "loading" | "ready" | "error";
  routePoints: RoutePoint[];
  title: string;
};

type RouteSort =
  | "date_desc"
  | "date_asc"
  | "distance_desc"
  | "distance_asc"
  | "duration_desc"
  | "duration_asc"
  | "best"
  | "improvement"
  | "consistency";

type RoutePremiumMetrics = {
  bestSeconds: number | null;
  latestSeconds: number | null;
  firstSeconds: number | null;
  improvementSeconds: number | null;
  trendSeconds: number | null;
  consistencyScore: number | null;
  timeline: Array<{ label: string; seconds: number }>;
  weeklyImprovementSeconds: number | null;
};

type PeriodYear = "all" | number;
type PeriodMonth = "all" | number;

const monthNames = [
  "Ene",
  "Feb",
  "Mar",
  "Abr",
  "May",
  "Jun",
  "Jul",
  "Ago",
  "Sep",
  "Oct",
  "Nov",
  "Dic",
];
const INITIAL_VISIBLE_ROUTES = 8;
const LOAD_MORE_ROUTES_STEP = 8;

type LazyElevationBlockProps = {
  routePoints: RoutePoint[];
  title: string;
  compact: boolean;
};

function LazyElevationBlock({ routePoints, title, compact }: LazyElevationBlockProps) {
  const [isVisible, setIsVisible] = useState(false);
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const node = hostRef.current;
    if (!node || isVisible) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setIsVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { rootMargin: "140px 0px" },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [isVisible]);

  return (
    <div ref={hostRef}>
      {isVisible ? (
        <ElevationProfile routePoints={routePoints} title={title} compact={compact} />
      ) : (
        <div className={styles.elevationSkeleton} aria-hidden="true" />
      )}
    </div>
  );
}

function formatDelta(seconds: number | null, bestSeconds: number | null): string {
  if (seconds === null || bestSeconds === null) {
    return "";
  }

  const diff = Math.round(seconds - bestSeconds);

  if (diff <= 0) {
    return "Mejor tiempo";
  }

  const minutes = Math.floor(diff / 60);
  const remainingSeconds = diff % 60;

  return `+${minutes}:${remainingSeconds.toString().padStart(2, "0")}`;
}

function formatTrend(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds)) {
    return "Sin tendencia";
  }

  const rounded = Math.round(seconds);
  if (rounded === 0) {
    return "Tendencia estable";
  }

  const abs = Math.abs(rounded);
  const min = Math.floor(abs / 60);
  const sec = abs % 60;
  const stamp = `${min}:${sec.toString().padStart(2, "0")}`;

  return rounded < 0 ? `↘ Mejora ${stamp}` : `↗ Más lento ${stamp}`;
}

function average(values: number[]): number | null {
  if (values.length === 0) {
    return null;
  }
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function buildTrendPath(values: number[], width: number, height: number): string {
  if (values.length < 2) {
    return "";
  }

  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = Math.max(max - min, 1);

  return values
    .map((value, index) => {
      const x = (index / Math.max(values.length - 1, 1)) * (width - 8) + 4;
      const y = (1 - (value - min) / range) * (height - 8) + 4;
      return `${index === 0 ? "M" : "L"} ${x.toFixed(2)} ${y.toFixed(2)}`;
    })
    .join(" ");
}

function calculateRouteMetrics(route: SavedRouteSummary): RoutePremiumMetrics {
  const validAttempts = route.attempts
    .filter((attempt) => typeof attempt.durationSeconds === "number" && attempt.durationSeconds > 0)
    .sort((left, right) => new Date(left.startedAt).getTime() - new Date(right.startedAt).getTime());
  const timeline = validAttempts.map((attempt) => ({
    label: attempt.startedAt.slice(5, 10),
    seconds: attempt.durationSeconds as number,
  }));

  if (timeline.length === 0) {
    return {
      bestSeconds: null,
      latestSeconds: null,
      firstSeconds: null,
      improvementSeconds: null,
      trendSeconds: null,
      consistencyScore: null,
      timeline: [],
      weeklyImprovementSeconds: null,
    };
  }

  const values = timeline.map((point) => point.seconds);
  const bestSeconds = Math.min(...values);
  const firstSeconds = values[0] ?? null;
  const latestSeconds = values[values.length - 1] ?? null;
  const improvementSeconds =
    firstSeconds !== null && Number.isFinite(firstSeconds)
      ? Math.max(0, firstSeconds - bestSeconds)
      : null;

  const lastThree = values.slice(-3);
  const prevThree = values.slice(-6, -3);
  const trendSeconds =
    lastThree.length > 0 && prevThree.length > 0
      ? (average(lastThree) ?? 0) - (average(prevThree) ?? 0)
      : null;

  const mean = average(values) ?? 0;
  const variance =
    values.reduce((sum, value) => sum + (value - mean) ** 2, 0) /
    Math.max(values.length, 1);
  const stdDev = Math.sqrt(Math.max(variance, 0));
  const coefficient = mean > 0 ? stdDev / mean : null;
  const consistencyScore =
    coefficient === null ? null : Math.max(0, Math.min(100, Math.round(100 - coefficient * 100)));
  const latestTimestamp = validAttempts[validAttempts.length - 1]
    ? new Date(validAttempts[validAttempts.length - 1].startedAt).getTime()
    : null;
  const oneWeekAgo = latestTimestamp ? latestTimestamp - 7 * 24 * 60 * 60 * 1000 : null;
  const latestWeek = latestTimestamp
    ? validAttempts.filter((attempt) => new Date(attempt.startedAt).getTime() >= (oneWeekAgo ?? 0))
    : [];
  const prevWeek = latestTimestamp
    ? validAttempts.filter((attempt) => {
        const ts = new Date(attempt.startedAt).getTime();
        return ts < (oneWeekAgo ?? 0) && ts >= (oneWeekAgo ?? 0) - 7 * 24 * 60 * 60 * 1000;
      })
    : [];
  const latestWeekAvg = average(latestWeek.map((attempt) => attempt.durationSeconds ?? 0).filter((v) => v > 0));
  const prevWeekAvg = average(prevWeek.map((attempt) => attempt.durationSeconds ?? 0).filter((v) => v > 0));
  const weeklyImprovementSeconds =
    latestWeekAvg !== null && prevWeekAvg !== null ? Math.max(0, prevWeekAvg - latestWeekAvg) : null;

  return {
    bestSeconds,
    latestSeconds,
    firstSeconds,
    improvementSeconds,
    trendSeconds,
    consistencyScore,
    timeline,
    weeklyImprovementSeconds,
  };
}

function getRouteMedal(metrics: RoutePremiumMetrics): { icon: string; label: string } | null {
  if ((metrics.weeklyImprovementSeconds ?? 0) >= 90) {
    return { icon: "🥇", label: "Mejora semanal top" };
  }
  if ((metrics.weeklyImprovementSeconds ?? 0) >= 45) {
    return { icon: "🥈", label: "Buen progreso semanal" };
  }
  if ((metrics.improvementSeconds ?? 0) >= 60) {
    return { icon: "🥉", label: "Marca personal en ruta" };
  }
  return null;
}

function latestAttemptTimestamp(route: SavedRouteSummary): number | null {
  let latest: number | null = null;
  for (const attempt of route.attempts) {
    const stamp = new Date(attempt.startedAt).getTime();
    if (!Number.isFinite(stamp)) {
      continue;
    }
    if (latest === null || stamp > latest) {
      latest = stamp;
    }
  }
  return latest;
}

function latestDistanceMeters(route: SavedRouteSummary): number | null {
  let latestStamp = Number.NEGATIVE_INFINITY;
  let latestDistance: number | null = null;

  for (const attempt of route.attempts) {
    if (attempt.distanceMeters === null) {
      continue;
    }
    const stamp = new Date(attempt.startedAt).getTime();
    if (!Number.isFinite(stamp)) {
      continue;
    }
    if (stamp >= latestStamp) {
      latestStamp = stamp;
      latestDistance = attempt.distanceMeters;
    }
  }
  return latestDistance;
}

function latestDurationSeconds(route: SavedRouteSummary): number | null {
  let latestStamp = Number.NEGATIVE_INFINITY;
  let latestDuration: number | null = null;

  for (const attempt of route.attempts) {
    if (attempt.durationSeconds === null) {
      continue;
    }
    const stamp = new Date(attempt.startedAt).getTime();
    if (!Number.isFinite(stamp)) {
      continue;
    }
    if (stamp >= latestStamp) {
      latestStamp = stamp;
      latestDuration = attempt.durationSeconds;
    }
  }
  return latestDuration;
}

export function RouteComparisonPanel({ activities, routes }: RouteComparisonPanelProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [routeSearch, setRouteSearch] = useState("");
  const [expandedRoutes, setExpandedRoutes] = useState<Record<string, boolean>>({});
  const [sortMode, setSortMode] = useState<RouteSort>("date_desc");
  const [compactRoutes, setCompactRoutes] = useState(true);
  const [selectedYear, setSelectedYear] = useState<PeriodYear>("all");
  const [selectedMonth, setSelectedMonth] = useState<PeriodMonth>("all");
  const [planTargetDate, setPlanTargetDate] = useState(() => toDateKey(new Date()));
  const [profilesByRouteId, setProfilesByRouteId] = useState<Record<string, RouteProfileState>>({});
  const [feedback, setFeedback] = useState(
    "Crea un trayecto desde una actividad base y luego añade más intentos para comparar tiempos.",
  );
  const [isSaving, setIsSaving] = useState(false);
  const [deletedRouteIds, setDeletedRouteIds] = useState<Record<string, true>>({});
  const [visibleRoutesCount, setVisibleRoutesCount] = useState(INITIAL_VISIBLE_ROUTES);
  const hasDateFilter = dateFrom.length > 0 || dateTo.length > 0;
  const deferredRouteSearch = useDeferredValue(routeSearch);
  const routeSearchValue = deferredRouteSearch.trim().toLowerCase();
  const yearsWithAttempts = useMemo(() => {
    const years = new Set<number>();

    for (const route of routes) {
      for (const attempt of route.attempts) {
        const year = Number(attempt.startedAt.slice(0, 4));
        if (Number.isFinite(year)) {
          years.add(year);
        }
      }
    }

    return [...years].sort((left, right) => right - left);
  }, [routes]);
  const monthsForSelectedYear = useMemo(() => {
    if (selectedYear === "all") {
      return [];
    }

    const months = new Set<number>();

    for (const route of routes) {
      for (const attempt of route.attempts) {
        const year = Number(attempt.startedAt.slice(0, 4));
        const month = Number(attempt.startedAt.slice(5, 7));

        if (year === selectedYear && Number.isFinite(month)) {
          months.add(month);
        }
      }
    }

    return [...months].sort((left, right) => left - right);
  }, [routes, selectedYear]);

  const hasPeriodFilter = selectedYear !== "all" || selectedMonth !== "all";

  useEffect(() => {
    if (selectedYear !== "all" && !yearsWithAttempts.includes(selectedYear)) {
      setSelectedYear("all");
      setSelectedMonth("all");
    }
  }, [selectedYear, yearsWithAttempts]);

  useEffect(() => {
    if (
      selectedYear !== "all" &&
      selectedMonth !== "all" &&
      !monthsForSelectedYear.includes(selectedMonth)
    ) {
      setSelectedMonth("all");
    }
  }, [selectedYear, selectedMonth, monthsForSelectedYear]);

  const filteredRoutes = useMemo(
    () =>
      routes
        .filter((route) => !deletedRouteIds[route.id])
        .map((route) => {
          const attemptsInRange = route.attempts.filter((attempt) => {
            const day = attempt.startedAt.slice(0, 10);
            const passFrom = dateFrom ? day >= dateFrom : true;
            const passTo = dateTo ? day <= dateTo : true;
            const periodYear = Number(attempt.startedAt.slice(0, 4));
            const periodMonth = Number(attempt.startedAt.slice(5, 7));
            const passYear = selectedYear === "all" ? true : periodYear === selectedYear;
            const passMonth =
              selectedMonth === "all"
                ? true
                : selectedYear === "all"
                  ? false
                  : periodMonth === selectedMonth;
            return passFrom && passTo && passYear && passMonth;
          });

          const bestDurationSeconds = attemptsInRange.reduce<number | null>((best, attempt) => {
            if (attempt.durationSeconds === null) {
              return best;
            }

            if (best === null || attempt.durationSeconds < best) {
              return attempt.durationSeconds;
            }

            return best;
          }, null);

          return {
            ...route,
            attempts: attemptsInRange,
            bestDurationSeconds,
          };
        })
        .filter((route) => (!hasDateFilter && !hasPeriodFilter ? true : route.attempts.length > 0)),
    [routes, dateFrom, dateTo, hasDateFilter, hasPeriodFilter, deletedRouteIds, selectedYear, selectedMonth],
  );
  const searchedRoutes = useMemo(() => {
    if (!routeSearchValue) {
      return filteredRoutes;
    }

    return filteredRoutes.filter((route) => route.name.toLowerCase().includes(routeSearchValue));
  }, [filteredRoutes, routeSearchValue]);
  const routesWithMetrics = useMemo(
    () =>
      searchedRoutes.map((route) => ({
        route,
        metrics: calculateRouteMetrics(route),
      })),
    [searchedRoutes],
  );
  const sortedRoutes = useMemo(() => {
    const list = [...routesWithMetrics];
    return list.sort((left, right) => {
      if (sortMode === "date_desc") {
        return (
          (latestAttemptTimestamp(right.route) ?? Number.NEGATIVE_INFINITY) -
          (latestAttemptTimestamp(left.route) ?? Number.NEGATIVE_INFINITY)
        );
      }

      if (sortMode === "date_asc") {
        return (
          (latestAttemptTimestamp(left.route) ?? Number.POSITIVE_INFINITY) -
          (latestAttemptTimestamp(right.route) ?? Number.POSITIVE_INFINITY)
        );
      }

      if (sortMode === "distance_desc") {
        return (
          (latestDistanceMeters(right.route) ?? Number.NEGATIVE_INFINITY) -
          (latestDistanceMeters(left.route) ?? Number.NEGATIVE_INFINITY)
        );
      }

      if (sortMode === "distance_asc") {
        return (
          (latestDistanceMeters(left.route) ?? Number.POSITIVE_INFINITY) -
          (latestDistanceMeters(right.route) ?? Number.POSITIVE_INFINITY)
        );
      }

      if (sortMode === "duration_desc") {
        return (
          (latestDurationSeconds(right.route) ?? Number.NEGATIVE_INFINITY) -
          (latestDurationSeconds(left.route) ?? Number.NEGATIVE_INFINITY)
        );
      }

      if (sortMode === "duration_asc") {
        return (
          (latestDurationSeconds(left.route) ?? Number.POSITIVE_INFINITY) -
          (latestDurationSeconds(right.route) ?? Number.POSITIVE_INFINITY)
        );
      }

      if (sortMode === "improvement") {
        return (right.metrics.improvementSeconds ?? -1) - (left.metrics.improvementSeconds ?? -1);
      }

      if (sortMode === "consistency") {
        return (right.metrics.consistencyScore ?? -1) - (left.metrics.consistencyScore ?? -1);
      }

      return (left.metrics.bestSeconds ?? Number.POSITIVE_INFINITY) -
        (right.metrics.bestSeconds ?? Number.POSITIVE_INFINITY);
    });
  }, [routesWithMetrics, sortMode]);
  const routesToRender = useMemo(
    () => sortedRoutes.slice(0, visibleRoutesCount),
    [sortedRoutes, visibleRoutesCount],
  );
  const hiddenRoutesCount = Math.max(sortedRoutes.length - routesToRender.length, 0);

  const premiumOverview = useMemo(() => {
    const attemptsTotal = searchedRoutes.reduce((sum, route) => sum + route.attempts.length, 0);
    const totalKm = searchedRoutes.reduce(
      (sum, route) =>
        sum +
        route.attempts.reduce(
          (inner, attempt) => inner + ((attempt.distanceMeters ?? 0) / 1000),
          0,
        ),
      0,
    );

    const mostImproved = routesWithMetrics
      .filter((item) => (item.metrics.improvementSeconds ?? 0) > 0)
      .sort(
        (left, right) =>
          (right.metrics.improvementSeconds ?? 0) - (left.metrics.improvementSeconds ?? 0),
      )[0];

    const mostConsistent = routesWithMetrics
      .filter((item) => item.metrics.consistencyScore !== null)
      .sort(
        (left, right) =>
          (right.metrics.consistencyScore ?? 0) - (left.metrics.consistencyScore ?? 0),
      )[0];

    return {
      routes: searchedRoutes.length,
      attemptsTotal,
      totalKm,
      mostImproved,
      mostConsistent,
    };
  }, [routesWithMetrics, searchedRoutes]);
  const activitiesById = useMemo(
    () => new Map(activities.map((activity) => [activity.id, activity])),
    [activities],
  );

  useEffect(() => {
    setVisibleRoutesCount(INITIAL_VISIBLE_ROUTES);
  }, [dateFrom, dateTo, routeSearchValue, sortMode, selectedYear, selectedMonth, compactRoutes]);

  async function loadRouteProfile(routeId: string, activityId: string) {
    setProfilesByRouteId((current) => ({
      ...current,
      [routeId]: {
        status: "loading",
        routePoints: [],
        title: "",
      },
    }));

    try {
      const response = await fetch(`/api/activities/${activityId}`);
      const payload = (await response.json()) as
        | { activity?: ActivityRecord; error?: string }
        | { error?: string };
      const activity = "activity" in payload ? payload.activity : undefined;

      if (!response.ok || !activity) {
        setProfilesByRouteId((current) => ({
          ...current,
          [routeId]: {
            status: "error",
            routePoints: [],
            title: "",
          },
        }));
        return;
      }

      setProfilesByRouteId((current) => ({
        ...current,
        [routeId]: {
          status: "ready",
          routePoints: activity.routePoints,
          title: activity.title,
        },
      }));
    } catch {
      setProfilesByRouteId((current) => ({
        ...current,
        [routeId]: {
          status: "error",
          routePoints: [],
          title: "",
        },
      }));
    }
  }

  async function submitTo(url: string, formData: FormData, successMessage: string) {
    setIsSaving(true);
    setFeedback("Guardando cambios...");

    try {
      const response = await fetch(url, {
        method: "POST",
        body: formData,
      });
      const payload = (await response.json()) as { error?: string };

      if (!response.ok) {
        setFeedback(payload.error ?? "No se ha podido guardar.");
        return;
      }

      setFeedback(successMessage);

      startTransition(() => {
        router.refresh();
      });
    } catch {
      setFeedback("Ha fallado la operación.");
    } finally {
      setIsSaving(false);
    }
  }

  async function importRoutes(source: "garmin" | "strava") {
    setIsSaving(true);
    setFeedback(`Importando trayectos desde ${source === "strava" ? "Strava" : "Garmin"}...`);

    try {
      const response = await fetch("/api/routes/import", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ source }),
      });
      const payload = (await response.json()) as { error?: string; created?: number; skipped?: number };

      if (!response.ok) {
        setFeedback(payload.error ?? "No se pudieron importar los trayectos.");
        return;
      }

      setFeedback(
        `Importación completada: ${payload.created ?? 0} creados, ${payload.skipped ?? 0} ya existentes.`,
      );

      startTransition(() => {
        router.refresh();
      });
    } catch {
      setFeedback("No se pudieron importar los trayectos.");
    } finally {
      setIsSaving(false);
    }
  }

  async function deleteRoute(routeId: string, routeName: string) {
    const accepted = window.confirm(`¿Borrar el trayecto "${routeName}"? Esta acción no se puede deshacer.`);

    if (!accepted) {
      return;
    }

    setIsSaving(true);
    setFeedback("Borrando trayecto...");

    try {
      const formData = new FormData();
      formData.set("intent", "delete");
      formData.set("routeId", routeId);

      let response = await fetch("/api/routes", {
        method: "POST",
        body: formData,
      });
      let payload = (await response.json()) as { error?: string };

      if (!response.ok) {
        response = await fetch(`/api/routes/${routeId}`, {
          method: "DELETE",
        });
        payload = (await response.json()) as { error?: string };
      }

      if (!response.ok) {
        setFeedback(payload.error ?? "No se pudo borrar el trayecto.");
        return;
      }

      setDeletedRouteIds((current) => ({
        ...current,
        [routeId]: true,
      }));
      setFeedback(`Trayecto "${routeName}" eliminado.`);

      startTransition(() => {
        router.refresh();
      });
    } catch {
      setFeedback("No se pudo borrar el trayecto.");
    } finally {
      setIsSaving(false);
    }
  }

  function sendRouteToPlan(route: SavedRouteSummary, metrics: RoutePremiumMetrics) {
    const bestMinutes =
      typeof metrics.bestSeconds === "number" && metrics.bestSeconds > 0
        ? Math.max(1, Math.round(metrics.bestSeconds / 60))
        : null;
    const recentDistanceKm = route.attempts[0]?.distanceMeters
      ? Number((route.attempts[0].distanceMeters / 1000).toFixed(1))
      : null;
    const targetType = bestMinutes ? "duration" : "distance";
    const targetValue = bestMinutes ?? recentDistanceKm ?? null;

    const result = addImportedWorkoutToPlan({
      dateKey: planTargetDate,
      name: `Trayecto · ${route.name}`,
      cardioTargetType: targetType,
      cardioTargetValue: targetValue,
      notes: `Importado desde trayectos (${route.attempts.length} intento(s)).`,
    });

    if (!result.ok) {
      setFeedback(result.error);
      return;
    }

    setFeedback(`Trayecto enviado al plan del ${result.dateKey}.`);
  }

  return (
    <section className={styles.panel}>
      <div className={styles.header}>
        <div>
          <p className={styles.eyebrow}>Trayectos</p>
          <h2>Compara tiempos por ruta habitual</h2>
        </div>
        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.buttonSecondary}
            disabled={isSaving || isPending}
            onClick={() => {
              void importRoutes("garmin");
            }}
          >
            Importar Garmin
          </button>
          <button
            type="button"
            className={styles.button}
            disabled={isSaving || isPending}
            onClick={() => {
              void importRoutes("strava");
            }}
          >
            Importar Strava
          </button>
        </div>
      </div>

      <section className={styles.premiumOverview}>
        <article className={styles.overviewCard}>
          <span>Rutas activas</span>
          <strong>{premiumOverview.routes}</strong>
          <small>{premiumOverview.attemptsTotal} intentos en el filtro actual</small>
        </article>
        <article className={styles.overviewCard}>
          <span>Kilómetros comparados</span>
          <strong>{premiumOverview.totalKm.toFixed(1)} km</strong>
          <small>Base para análisis de consistencia y tendencia</small>
        </article>
        <article className={styles.overviewCard}>
          <span>Mayor mejora</span>
          <strong>{premiumOverview.mostImproved?.route.name ?? "Sin datos"}</strong>
          <small>
            {premiumOverview.mostImproved?.metrics.improvementSeconds
              ? `-${formatDuration(premiumOverview.mostImproved.metrics.improvementSeconds)}`
              : "Aún no hay mejoras detectadas"}
          </small>
        </article>
        <article className={styles.overviewCard}>
          <span>Ruta más consistente</span>
          <strong>{premiumOverview.mostConsistent?.route.name ?? "Sin datos"}</strong>
          <small>
            {premiumOverview.mostConsistent?.metrics.consistencyScore !== null
              ? `${premiumOverview.mostConsistent.metrics.consistencyScore}% de estabilidad`
              : "Necesitas varios intentos para medirla"}
          </small>
        </article>
      </section>

      <GarminExportPanel />

      <div className={styles.forms}>
        <form
          className={styles.form}
          action={(formData) => {
            void submitTo("/api/routes", formData, "Trayecto creado y primer intento añadido.");
          }}
        >
          <h3>Crear trayecto</h3>
          <input name="name" type="text" placeholder="Ej. Subida al puerto" className={styles.input} />
          <select name="activityId" className={styles.input} defaultValue="">
            <option value="" disabled>
              Elige la actividad base
            </option>
            {activities.map((activity) => (
              <option key={activity.id} value={activity.id}>
                {activity.title} · {formatDate(activity.startedAt)}
              </option>
            ))}
          </select>
          <textarea
            name="notes"
            rows={3}
            placeholder="Notas opcionales"
            className={styles.textarea}
          />
          <button type="submit" className={styles.button} disabled={isSaving || isPending}>
            {isSaving || isPending ? "Guardando..." : "Crear trayecto"}
          </button>
        </form>

        <form
          className={styles.form}
          action={(formData) => {
            void submitTo(
              "/api/routes/assign",
              formData,
              "Intento añadido al trayecto para comparar tiempos.",
            );
          }}
        >
          <h3>Añadir intento</h3>
          <select name="routeId" className={styles.input} defaultValue="">
            <option value="" disabled>
              Elige un trayecto
            </option>
            {routes.map((route) => (
              <option key={route.id} value={route.id}>
                {route.name} · {formatSport(route.sport)}
              </option>
            ))}
          </select>
          <select name="activityId" className={styles.input} defaultValue="">
            <option value="" disabled>
              Elige la actividad
            </option>
            {activities.map((activity) => (
              <option key={activity.id} value={activity.id}>
                {activity.title} · {formatDate(activity.startedAt)}
              </option>
            ))}
          </select>
          <p className={styles.helpText}>
            Solo podrás mezclar actividades del mismo deporte dentro de un mismo trayecto.
          </p>
          <button type="submit" className={styles.buttonSecondary} disabled={isSaving || isPending}>
            {isSaving || isPending ? "Guardando..." : "Añadir intento"}
          </button>
        </form>
      </div>

      <p className={styles.feedback}>{feedback}</p>

      <div className={styles.periodTabs}>
        <div className={styles.periodGroup}>
          <span className={styles.periodLabel}>Año</span>
          <div className={styles.periodButtons}>
            <button
              type="button"
              className={selectedYear === "all" ? styles.periodButtonActive : styles.periodButton}
              onClick={() => {
                setSelectedYear("all");
                setSelectedMonth("all");
              }}
            >
              Todos
            </button>
            {yearsWithAttempts.map((year) => (
              <button
                key={year}
                type="button"
                className={selectedYear === year ? styles.periodButtonActive : styles.periodButton}
                onClick={() => {
                  setSelectedYear(year);
                  setSelectedMonth("all");
                }}
              >
                {year}
              </button>
            ))}
          </div>
        </div>
        <div className={styles.periodGroup}>
          <span className={styles.periodLabel}>Mes</span>
          <div className={styles.periodButtons}>
            <button
              type="button"
              className={selectedMonth === "all" ? styles.periodButtonActive : styles.periodButton}
              onClick={() => {
                setSelectedMonth("all");
              }}
              disabled={selectedYear === "all"}
            >
              Todos
            </button>
            {monthsForSelectedYear.map((month) => (
              <button
                key={month}
                type="button"
                className={selectedMonth === month ? styles.periodButtonActive : styles.periodButton}
                onClick={() => {
                  setSelectedMonth(month);
                }}
                disabled={selectedYear === "all"}
              >
                {monthNames[month - 1]}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className={styles.filtersBar}>
        <div className={styles.dateFields}>
          <label>
            Plan (fecha)
            <input
              type="date"
              value={planTargetDate}
              onChange={(event) => setPlanTargetDate(event.target.value)}
              className={styles.dateInput}
            />
          </label>
          <label>
            Desde
            <input
              type="date"
              value={dateFrom}
              onChange={(event) => setDateFrom(event.target.value)}
              className={styles.dateInput}
            />
          </label>
          <label>
            Hasta
            <input
              type="date"
              value={dateTo}
              onChange={(event) => setDateTo(event.target.value)}
              className={styles.dateInput}
            />
          </label>
        </div>
        <input
          type="search"
          placeholder="Buscar trayecto"
          value={routeSearch}
          onChange={(event) => setRouteSearch(event.target.value)}
          className={styles.searchInput}
        />
        <button
          type="button"
          className={styles.clearButton}
          onClick={() => {
            setDateFrom("");
            setDateTo("");
            setRouteSearch("");
            setSelectedYear("all");
            setSelectedMonth("all");
          }}
        >
          Limpiar filtros
        </button>
        <div className={styles.sortGroup}>
          <span>Ordenar:</span>
          <select
            className={styles.sortSelect}
            value={sortMode}
            onChange={(event) => setSortMode(event.target.value as RouteSort)}
          >
            <option value="date_desc">Más reciente</option>
            <option value="date_asc">Más antiguo</option>
            <option value="distance_desc">Más largo</option>
            <option value="distance_asc">Más corto</option>
            <option value="duration_desc">Más tiempo</option>
            <option value="duration_asc">Menos tiempo</option>
            <option value="best">Mejor tiempo</option>
            <option value="improvement">Mayor mejora</option>
            <option value="consistency">Consistencia</option>
          </select>
        </div>
        <button
          type="button"
          className={compactRoutes ? styles.compactButtonActive : styles.compactButton}
          onClick={() => setCompactRoutes((prev) => !prev)}
        >
          {compactRoutes ? "Vista compacta" : "Vista detallada"}
        </button>
      </div>

      <div className={styles.routes}>
        {sortedRoutes.length === 0 ? (
          <div className={styles.empty}>
            <h3>{routes.length === 0 ? "Aún no tienes trayectos" : "Sin resultados en ese rango"}</h3>
            <p>
              {routes.length === 0
                ? "Crea uno desde una actividad existente y úsalo como referencia para comparar tiempos."
                : "Prueba ampliando las fechas para ver más rutas e intentos."}
            </p>
          </div>
        ) : (
          routesToRender.map(({ route, metrics }) => {
            const expanded = expandedRoutes[route.id] ?? false;
            const attemptsToRender = expanded
              ? route.attempts
              : route.attempts.slice(0, compactRoutes ? 3 : 6);
            const hiddenAttempts = Math.max(route.attempts.length - attemptsToRender.length, 0);
            const bestAttempt =
              route.attempts.find((attempt) => attempt.durationSeconds !== null) ?? route.attempts[0];
            const localProfileActivity = bestAttempt
              ? activitiesById.get(bestAttempt.activityId)
              : undefined;
            const profileState = profilesByRouteId[route.id];
            const medal = getRouteMedal(metrics);
            const profilePoints =
              localProfileActivity?.routePoints && localProfileActivity.routePoints.length > 1
                ? localProfileActivity.routePoints
                : profileState?.status === "ready"
                  ? profileState.routePoints
                  : [];

            return (
              <article key={route.id} className={styles.routeCard}>
                <div className={styles.routeHeader}>
                  <div>
                    <h3>
                      {route.name}
                      {medal ? <span className={styles.routeMedal}> {medal.icon} {medal.label}</span> : null}
                    </h3>
                    <p>
                      {formatSport(route.sport)} · {route.attempts.length} intento(s)
                      {hasDateFilter ? " en rango" : ""}
                    </p>
                  </div>
                  <div className={styles.routeHeaderActions}>
                    <strong>{formatDuration(metrics.bestSeconds)}</strong>
                    <button
                      type="button"
                      className={styles.planButton}
                      onClick={() => {
                        sendRouteToPlan(route, metrics);
                      }}
                    >
                      Enviar al plan
                    </button>
                    <button
                      type="button"
                      className={styles.deleteButton}
                      disabled={isSaving || isPending}
                      onClick={() => {
                        void deleteRoute(route.id, route.name);
                      }}
                    >
                      Borrar trayecto
                    </button>
                  </div>
                </div>

                <div className={styles.premiumRow}>
                  <span className={styles.premiumChip}>
                    Mejora: {metrics.improvementSeconds ? `-${formatDuration(metrics.improvementSeconds)}` : "Sin dato"}
                  </span>
                  <span className={styles.premiumChip}>
                    Tendencia: {formatTrend(metrics.trendSeconds)}
                  </span>
                  <span className={styles.premiumChip}>
                    Consistencia: {metrics.consistencyScore !== null ? `${metrics.consistencyScore}%` : "Sin dato"}
                  </span>
                </div>

                {!compactRoutes && metrics.timeline.length > 1 ? (
                  <div className={styles.trendChartWrap}>
                    <svg viewBox="0 0 240 56" className={styles.trendChart} role="img" aria-label={`Tendencia de tiempos en ${route.name}`}>
                      <path
                        d={buildTrendPath(
                          metrics.timeline.map((point) => point.seconds),
                          240,
                          56,
                        )}
                        className={styles.trendLine}
                      />
                    </svg>
                  </div>
                ) : null}

                <div className={styles.attempts}>
                  {route.attempts.length === 0 ? (
                    <p className={styles.helpText}>Sin intentos todavía.</p>
                  ) : (
                    attemptsToRender.map((attempt, index) => (
                      <Link
                        key={attempt.activityId}
                        href={`/activity/${attempt.activityId}`}
                        className={styles.attemptRow}
                      >
                        <div>
                          <span className={styles.rank}>#{index + 1}</span>
                          <strong>{attempt.title}</strong>
                          <small>
                            {formatDate(attempt.startedAt)} · {formatSourceFormat(attempt.sourceFormat)}
                          </small>
                        </div>
                        <div className={styles.attemptStats}>
                          <span>{formatDuration(attempt.durationSeconds)}</span>
                          <small>{formatDelta(attempt.durationSeconds, route.bestDurationSeconds)}</small>
                          <small>{formatDistance(attempt.distanceMeters)}</small>
                        </div>
                      </Link>
                    ))
                  )}

                  {hiddenAttempts > 0 ? (
                    <button
                      type="button"
                      className={styles.expandButton}
                      onClick={() =>
                        setExpandedRoutes((current) => ({
                          ...current,
                          [route.id]: true,
                        }))
                      }
                    >
                      Ver {hiddenAttempts} intento(s) más
                    </button>
                  ) : null}
                </div>

                {!compactRoutes || expanded ? (
                  <div className={styles.elevationWrap}>
                    {profilePoints.length > 1 ? (
                      <LazyElevationBlock
                        routePoints={profilePoints}
                        title={`Altimetría · ${route.name}`}
                        compact={compactRoutes}
                      />
                    ) : bestAttempt ? (
                      <div className={styles.profileFallback}>
                        <p>
                          Carga la altimetría del mejor intento para ver el perfil de elevación de este trayecto.
                        </p>
                        <button
                          type="button"
                          className={styles.expandButton}
                          disabled={profileState?.status === "loading"}
                          onClick={() => {
                            void loadRouteProfile(route.id, bestAttempt.activityId);
                          }}
                        >
                          {profileState?.status === "loading"
                            ? "Cargando altimetría..."
                            : "Cargar altimetría"}
                        </button>
                        {profileState?.status === "error" ? (
                          <small>No se pudo cargar la altimetría de ese intento.</small>
                        ) : null}
                      </div>
                    ) : (
                      <p className={styles.helpText}>Este trayecto no tiene intentos para calcular altimetría.</p>
                    )}
                  </div>
                ) : (
                  <button
                    type="button"
                    className={styles.expandButton}
                    onClick={() =>
                      setExpandedRoutes((current) => ({
                        ...current,
                        [route.id]: true,
                      }))
                    }
                  >
                    Ver detalle
                  </button>
                )}
              </article>
            );
          })
        )}
      </div>
      {hiddenRoutesCount > 0 ? (
        <div className={styles.moreRoutesActions}>
          <button
            type="button"
            className={styles.expandButton}
            onClick={() => setVisibleRoutesCount((current) => current + LOAD_MORE_ROUTES_STEP)}
          >
            Mostrar más trayectos ({hiddenRoutesCount})
          </button>
        </div>
      ) : null}
    </section>
  );
}
