"use client";

import dynamic from "next/dynamic";
import { startTransition, useEffect, useMemo, useState, useTransition } from "react";

import styles from "@/app/page.module.css";
import { formatDistance, formatDuration } from "@/lib/format";
import { type DayFocus, getPlanForDate, getStrengthForPlan, MUSCLE_LABELS } from "@/lib/training-plan";
import { ExerciseAnimation, MuscleMap } from "@/components/exercise-figure";
import {
  getNutritionDaySummary,
  type NutritionDaySummary,
  nutritionDateKey,
  readNutritionStore,
} from "@/lib/nutrition";
import type { StoicQuote } from "@/lib/stoic-quotes";
import {
  BRAND_SETTINGS_STORAGE_KEY,
  DEFAULT_BRAND_SETTINGS,
  normalizeBrandSettings,
  parseBrandSettings,
  type BrandSettings,
} from "@/lib/branding";
import type {
  ActivityRecord,
  ChallengeProgress,
  DistanceAnalytics,
  HabitSummary,
  PremiumInsights,
  PremiumTrainingAnalytics,
  SavedRouteSummary,
  StravaStatus,
} from "@/lib/types";

type HomeTab =
  | "resumen"
  | "sincronizar"
  | "entrenos"
  | "retos"
  | "trayectos"
  | "plan"
  | "habitos"
  | "agenda"
  | "alcohol"
  | "peso"
  | "nutricion"
  | "branding";

const UploadForm = dynamic(
  () => import("@/components/upload-form").then((mod) => mod.UploadForm),
);
const StravaPanel = dynamic(
  () => import("@/components/strava-panel").then((mod) => mod.StravaPanel),
);
const ActivityDashboard = dynamic(
  () => import("@/components/activity-dashboard").then((mod) => mod.ActivityDashboard),
  { loading: () => <PanelSkeleton /> },
);
const ChallengePanel = dynamic(
  () => import("@/components/challenge-panel").then((mod) => mod.ChallengePanel),
);
const RouteComparisonPanel = dynamic(
  () => import("@/components/route-comparison-panel").then((mod) => mod.RouteComparisonPanel),
  { loading: () => <PanelSkeleton /> },
);
const TrainingPlanPanel = dynamic(
  () => import("@/components/training-plan-panel").then((mod) => mod.TrainingPlanPanel),
);
const AnalyticsPanel = dynamic(
  () => import("@/components/analytics-panel").then((mod) => mod.AnalyticsPanel),
);
const PremiumTrainingPanel = dynamic(
  () => import("@/components/premium-training-panel").then((mod) => mod.PremiumTrainingPanel),
  { loading: () => <PanelSkeleton /> },
);
const HabitsPanel = dynamic(
  () => import("@/components/habits-panel").then((mod) => mod.HabitsPanel),
  { loading: () => <PanelSkeleton /> },
);
const AgendaPanel = dynamic(
  () => import("@/components/agenda-panel").then((mod) => mod.AgendaPanel),
  { loading: () => <PanelSkeleton /> },
);
const WeightControlPanel = dynamic(
  () => import("@/components/weight-control-panel").then((mod) => mod.WeightControlPanel),
);
const NutritionPanel = dynamic(
  () => import("@/components/nutrition-panel").then((mod) => mod.NutritionPanel),
  { loading: () => <PanelSkeleton /> },
);
const SobrietyChallengePanel = dynamic(
  () => import("@/components/sobriety-challenge-panel").then((mod) => mod.SobrietyChallengePanel),
  { loading: () => <PanelSkeleton /> },
);
const BrandSettingsPanel = dynamic(
  () => import("@/components/brand-settings-panel").then((mod) => mod.BrandSettingsPanel),
  { loading: () => <PanelSkeleton /> },
);

const tabPrefetchers: Partial<Record<HomeTab, () => void>> = {
  sincronizar: () => {
    void import("@/components/strava-panel");
    void import("@/components/upload-form");
  },
  entrenos: () => {
    void import("@/components/activity-dashboard");
  },
  retos: () => {
    void import("@/components/challenge-panel");
  },
  trayectos: () => {
    void import("@/components/route-comparison-panel");
  },
  plan: () => {
    void import("@/components/training-plan-panel");
  },
  habitos: () => {
    void import("@/components/habits-panel");
  },
  agenda: () => {
    void import("@/components/agenda-panel");
  },
  alcohol: () => {
    void import("@/components/sobriety-challenge-panel");
  },
  peso: () => {
    void import("@/components/weight-control-panel");
  },
  branding: () => {
    void import("@/components/brand-settings-panel");
  },
};

const tabs: { value: HomeTab; label: string; icon: string }[] = [
  { value: "resumen", label: "Resumen", icon: "◴" },
  { value: "sincronizar", label: "Sincronizar", icon: "↺" },
  { value: "entrenos", label: "Actividades", icon: "▦" },
  { value: "retos", label: "Retos", icon: "◉" },
  { value: "trayectos", label: "Trayectos", icon: "⌁" },
  { value: "plan", label: "Plan semanal", icon: "☰" },
  { value: "habitos", label: "Hábitos", icon: "✓" },
  { value: "agenda", label: "Agenda/Diario", icon: "✎" },
  { value: "alcohol", label: "Reto sin alcohol", icon: "◐" },
  { value: "peso", label: "Control de peso", icon: "◌" },
  { value: "nutricion", label: "Nutricion", icon: "◍" },
  { value: "branding", label: "Brand settings", icon: "✦" },
];

const TAB_STORAGE_KEY = "trainvic-active-tab";
const THEME_STORAGE_KEY = "trainvic-theme";
const TAB_USAGE_STORAGE_KEY = "trainvic-tab-usage-v1";

function toCssUrlValue(url: string): string {
  return `url("${url.replace(/"/g, '\\"')}")`;
}

function applyBrandSettingsToDocument(settings: BrandSettings) {
  document.documentElement.style.setProperty("--brand-1", settings.brandPrimary);
  document.documentElement.style.setProperty("--brand-2", settings.brandSecondary);
  document.documentElement.style.setProperty("--brand-page-bg", settings.pageBackground);
  document.documentElement.style.setProperty("--brand-watermark-image", toCssUrlValue(settings.logoUrl));
  document.documentElement.style.setProperty(
    "--brand-watermark-opacity",
    settings.watermarkOpacity.toFixed(2),
  );
}

function PanelSkeleton() {
  return (
    <div className={styles.panelSkeleton} aria-hidden="true">
      <div className={styles.panelSkeletonHead} />
      <div className={styles.panelSkeletonRow} />
      <div className={styles.panelSkeletonRow} />
      <div className={`${styles.panelSkeletonRow} ${styles.panelSkeletonRowShort}`} />
    </div>
  );
}

function readTabUsage(): Partial<Record<HomeTab, number>> {
  if (typeof window === "undefined") {
    return {};
  }
  try {
    const raw = window.localStorage.getItem(TAB_USAGE_STORAGE_KEY);
    if (!raw) {
      return {};
    }
    const parsed = JSON.parse(raw) as Partial<Record<HomeTab, number>>;
    return parsed ?? {};
  } catch {
    return {};
  }
}

function trackTabUsage(tab: HomeTab) {
  const usage = readTabUsage();
  usage[tab] = (usage[tab] ?? 0) + 1;
  if (typeof window !== "undefined") {
    window.localStorage.setItem(TAB_USAGE_STORAGE_KEY, JSON.stringify(usage));
  }
}

function isHomeTab(value: string | null): value is HomeTab {
  return tabs.some((tab) => tab.value === value);
}

function localDateKey(value: Date): string {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function isWeeklyChallenge(startDate: string, endDate: string): boolean {
  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T23:59:59`);
  const diffDays = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  return diffDays <= 8;
}

function isChallengeActiveToday(startDate: string, endDate: string): boolean {
  const today = localDateKey(new Date());
  return today >= startDate && today <= endDate;
}

function formatChallengeDescription(challenge: ChallengeProgress): string {
  const sportLabel =
    challenge.sport === "all"
      ? "todos los deportes"
      : challenge.sport === "cycling"
        ? "bici"
        : challenge.sport === "running"
          ? "running"
          : "otros";

  const metricLabel =
    challenge.metric === "distance"
      ? `${challenge.targetValue.toFixed(1)} km`
      : challenge.metric === "duration"
        ? `${challenge.targetValue.toFixed(1)} h`
        : challenge.metric === "elevation"
          ? `${Math.round(challenge.targetValue)} m+`
          : `${Math.round(challenge.targetValue)} sesiones`;

  return `Objetivo: ${metricLabel} · ${sportLabel} · ${challenge.startDate} → ${challenge.endDate}`;
}

function formatMinutes(value: number): string {
  return `${Math.round(value)} min`;
}

function formatLoadDelta(deltaRatio: number | null): string {
  if (deltaRatio === null) {
    return "Sin referencia";
  }

  const sign = deltaRatio >= 0 ? "+" : "";
  return `${sign}${Math.round(deltaRatio * 100)}%`;
}

function getCoachTip(input: {
  readiness: PremiumInsights["readinessLabel"];
  remainingMinutes: number;
  weeklyChallenges: number;
  todayFocus: DayFocus;
}): string {
  if (input.todayFocus === "Descanso") {
    return "Día de descarga: movilidad suave, paseo y recuperación activa.";
  }

  if (input.readiness === "Baja") {
    return "Readiness baja: prioriza Z1-Z2, técnica o fuerza ligera.";
  }

  if (input.remainingMinutes > 75) {
    return "Sesión recomendada: bloque principal + bloque suave para acercarte al objetivo diario.";
  }

  if (input.weeklyChallenges > 0) {
    return "Buen momento para sumar progreso a tus retos semanales activos.";
  }

  return "Readiness alta: día ideal para trabajo de calidad controlada.";
}

type Achievement = {
  id: string;
  icon: string;
  title: string;
  detail: string;
  unlocked: boolean;
};

function getAchievements(input: {
  sessions: number;
  totalKm: number;
  streak: number;
  weeklyXp: number;
  cycling: number;
}): Achievement[] {
  const { sessions, totalKm, streak, weeklyXp, cycling } = input;
  return [
    { id: "first", icon: "🎯", title: "Primer entreno", detail: "Registra tu primera sesión", unlocked: sessions >= 1 },
    { id: "s10", icon: "🔥", title: "10 sesiones", detail: "Acumula 10 entrenos", unlocked: sessions >= 10 },
    { id: "s50", icon: "💪", title: "50 sesiones", detail: "Acumula 50 entrenos", unlocked: sessions >= 50 },
    { id: "km100", icon: "🚴", title: "100 km", detail: "Suma 100 km en total", unlocked: totalKm >= 100 },
    { id: "km500", icon: "🏔️", title: "500 km", detail: "Suma 500 km en total", unlocked: totalKm >= 500 },
    { id: "km1000", icon: "🌍", title: "1.000 km", detail: "Suma 1.000 km en total", unlocked: totalKm >= 1000 },
    { id: "streak7", icon: "⚡", title: "Racha de 7", detail: "7 días seguidos activo", unlocked: streak >= 7 },
    { id: "streak30", icon: "🏆", title: "Racha de 30", detail: "30 días seguidos activo", unlocked: streak >= 30 },
    { id: "cycling25", icon: "🚵", title: "Ciclista", detail: "25 salidas en bici", unlocked: cycling >= 25 },
    { id: "xp500", icon: "✨", title: "500 XP", detail: "Gana 500 XP en una semana", unlocked: weeklyXp >= 500 },
  ];
}

type HomeTabsShellProps = {
  initialTab: HomeTab;
  dailyQuote: StoicQuote;
  stravaMessage: string | null;
  stravaStatus: StravaStatus;
  activities: ActivityRecord[];
  totalActivitiesCount: number;
  challenges: ChallengeProgress[];
  savedRoutes: SavedRouteSummary[];
  habits: HabitSummary[];
  analytics: DistanceAnalytics;
  premiumInsights: PremiumInsights;
  premiumTrainingAnalytics: PremiumTrainingAnalytics;
  totalDistance: number;
  totalDuration: number;
  cyclingCount: number;
  runningCount: number;
};

export function HomeTabsShell({
  initialTab,
  dailyQuote,
  stravaMessage,
  stravaStatus,
  activities,
  totalActivitiesCount,
  challenges,
  savedRoutes,
  habits,
  analytics,
  premiumInsights,
  premiumTrainingAnalytics,
  totalDistance,
  totalDuration,
  cyclingCount,
  runningCount,
}: HomeTabsShellProps) {
  const [isPending, beginTabTransition] = useTransition();
  const [activeTab, setActiveTab] = useState<HomeTab>(() => {
    if (typeof window === "undefined") {
      return initialTab;
    }

    const params = new URLSearchParams(window.location.search);
    const urlTab = params.get("tab");
    if (isHomeTab(urlTab)) {
      return urlTab;
    }

    const storedTab = window.localStorage.getItem(TAB_STORAGE_KEY);
    if (isHomeTab(storedTab)) {
      return storedTab;
    }

    return initialTab;
  });
  const [theme, setTheme] = useState<"dark" | "light">(() => {
    if (typeof window === "undefined") {
      return "dark";
    }

    const storedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (storedTheme === "light" || storedTheme === "dark") {
      return storedTheme;
    }

    return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  });
  const [brandSettings, setBrandSettings] = useState<BrandSettings>(() => {
    if (typeof window === "undefined") {
      return DEFAULT_BRAND_SETTINGS;
    }

    return parseBrandSettings(window.localStorage.getItem(BRAND_SETTINGS_STORAGE_KEY));
  });
  const activeLabel = tabs.find((tab) => tab.value === activeTab)?.label ?? "Resumen";
  const todayPlan = useMemo(() => getPlanForDate(new Date()), []);
  const todayStrength = useMemo(() => getStrengthForPlan(todayPlan), [todayPlan]);
  const [openExerciseId, setOpenExerciseId] = useState<string | null>(null);
  const [nutritionSummary, setNutritionSummary] = useState<NutritionDaySummary | null>(null);

  useEffect(() => {
    setNutritionSummary(
      getNutritionDaySummary(readNutritionStore(), nutritionDateKey(new Date())),
    );
  }, [activeTab]);

  const achievements = useMemo(
    () =>
      getAchievements({
        sessions: totalActivitiesCount,
        totalKm: totalDistance / 1000,
        streak: premiumInsights.consistencyStreakDays,
        weeklyXp: premiumInsights.weeklyXp,
        cycling: cyclingCount,
      }),
    [
      totalActivitiesCount,
      totalDistance,
      premiumInsights.consistencyStreakDays,
      premiumInsights.weeklyXp,
      cyclingCount,
    ],
  );
  const unlockedAchievements = achievements.filter((item) => item.unlocked).length;
  const weeklyChallenges = useMemo(
    () =>
      challenges.filter(
        (challenge) =>
          isWeeklyChallenge(challenge.startDate, challenge.endDate) &&
          isChallengeActiveToday(challenge.startDate, challenge.endDate),
      ),
    [challenges],
  );
  const todayKey = localDateKey(new Date());
  const trainedTodayMinutes = useMemo(
    () =>
      Math.round(
        activities
          .filter((activity) => activity.startedAt.slice(0, 10) === todayKey)
          .reduce((sum, activity) => sum + ((activity.durationSeconds ?? 0) / 60), 0),
      ),
    [activities, todayKey],
  );
  const dailyTargetMinutes = todayPlan.focus === "Descanso" ? 0 : 120;
  const remainingMinutes = Math.max(dailyTargetMinutes - trainedTodayMinutes, 0);
  const progressRatio =
    dailyTargetMinutes > 0
      ? Math.min(trainedTodayMinutes / dailyTargetMinutes, 1)
      : 1;
  const coachTip = getCoachTip({
    readiness: premiumInsights.readinessLabel,
    remainingMinutes,
    weeklyChallenges: weeklyChallenges.length,
    todayFocus: todayPlan.focus,
  });

  useEffect(() => {
    startTransition(() => {
      window.localStorage.setItem(TAB_STORAGE_KEY, activeTab);
      const url = new URL(window.location.href);
      url.searchParams.set("tab", activeTab);
      window.history.replaceState({}, "", url);
    });
    trackTabUsage(activeTab);
  }, [activeTab]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  useEffect(() => {
    const normalized = normalizeBrandSettings(brandSettings);
    applyBrandSettingsToDocument(normalized);
    window.localStorage.setItem(BRAND_SETTINGS_STORAGE_KEY, JSON.stringify(normalized));
    document.title = `${normalized.appName} · Panel premium`;
  }, [brandSettings]);

  useEffect(() => {
    const preloadTabs = () => {
      void import("@/components/activity-dashboard");
      void import("@/components/route-comparison-panel");
      void import("@/components/analytics-panel");
      void import("@/components/habits-panel");
      void import("@/components/agenda-panel");
      void import("@/components/sobriety-challenge-panel");
      void import("@/components/weight-control-panel");
      void import("@/components/brand-settings-panel");
    };
    const preloadMostUsedTabs = () => {
      const usage = readTabUsage();
      const topTabs = tabs
        .map((tab) => ({ tab: tab.value, score: usage[tab.value] ?? 0 }))
        .filter((item) => item.tab !== activeTab)
        .sort((left, right) => right.score - left.score)
        .slice(0, 2);

      for (const item of topTabs) {
        tabPrefetchers[item.tab]?.();
      }
    };
    const withIdleApi = globalThis as typeof globalThis & {
      requestIdleCallback?: (
        callback: IdleRequestCallback,
        options?: IdleRequestOptions,
      ) => number;
      cancelIdleCallback?: (handle: number) => void;
    };

    if (withIdleApi.requestIdleCallback && withIdleApi.cancelIdleCallback) {
      const callbackId = withIdleApi.requestIdleCallback(() => {
        preloadTabs();
        preloadMostUsedTabs();
      }, { timeout: 1200 });
      return () => withIdleApi.cancelIdleCallback?.(callbackId);
    }

    const timeoutId = setTimeout(() => {
      preloadTabs();
      preloadMostUsedTabs();
    }, 400);
    return () => clearTimeout(timeoutId);
  }, [activeTab]);

  return (
    <>
      <div className={styles.dashboardLayout}>
        <aside className={styles.sidebar}>
          <div className={styles.sidebarTop}>
            <div className={styles.brandIdentity}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={brandSettings.logoUrl} alt={brandSettings.appName} className={styles.brandLogo} />
            </div>
            <h1>Panel premium</h1>
            <p className={styles.sidebarCopy}>
              Diseño premium, métricas claras y control total de tus actividades.
            </p>
          </div>

          <nav className={styles.sidebarTabs} aria-label="Secciones principales">
            {tabs.map((tab) => (
              <button
                key={tab.value}
                type="button"
                className={tab.value === activeTab ? styles.sidebarTabActive : styles.sidebarTab}
                onClick={() => {
                  beginTabTransition(() => {
                    setActiveTab(tab.value);
                  });
                }}
                onMouseEnter={() => tabPrefetchers[tab.value]?.()}
                onFocus={() => tabPrefetchers[tab.value]?.()}
              >
                <span className={styles.tabIcon}>{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            ))}
          </nav>

          <div className={styles.sidebarStats}>
            <article className={styles.sidebarMetric}>
              <span>Sesiones</span>
              <strong>{totalActivitiesCount}</strong>
            </article>
            <article className={styles.sidebarMetric}>
              <span>Km totales</span>
              <strong>{formatDistance(totalDistance)}</strong>
            </article>
            <article className={styles.sidebarMetric}>
              <span>Tiempo total</span>
              <strong>{formatDuration(totalDuration)}</strong>
            </article>
          </div>
        </aside>

        <section className={styles.mainPane}>
          <header className={styles.compactHeader}>
            <p className={styles.activeTabHint}>
              Sección actual: <strong>{activeLabel}</strong>
              {isPending ? <span className={styles.pendingDot}> · cargando…</span> : null}
            </p>
            <button
              type="button"
              className={styles.themeToggle}
              onClick={() => {
                setTheme((current) => (current === "dark" ? "light" : "dark"));
              }}
            >
              {theme === "dark" ? "Modo día" : "Modo noche"}
            </button>
          </header>

          {activeTab !== "resumen" ? (
            <div className={styles.stoicBar} title={`${dailyQuote.text} — ${dailyQuote.author}`}>
              <span className={styles.stoicBarText}>“{dailyQuote.text}”</span>
              <span className={styles.stoicBarAuthor}>— {dailyQuote.author}</span>
            </div>
          ) : null}

          <section className={`${styles.tabContent} ${isPending ? styles.tabContentPending : ""}`}>
            {activeTab === "resumen" ? (
              <>
                <section className={styles.stoicCard}>
                  <p className={styles.stoicEyebrow}>Estoicismo · Frase del día</p>
                  <blockquote className={styles.stoicQuote}>
                    “{dailyQuote.text}”
                  </blockquote>
                  <p className={styles.stoicAuthor}>— {dailyQuote.author}</p>
                </section>

                <section className={styles.statsRow}>
                  <article className={styles.statCard}>
                    <span className={styles.cardTopLabel}>
                      <i className={styles.iconDot}>▣</i> Sesiones guardadas
                    </span>
                    <strong>{totalActivitiesCount}</strong>
                    <p>Todo tu histórico queda guardado localmente en SQLite.</p>
                  </article>
                  <article className={styles.statCard}>
                    <span className={styles.cardTopLabel}>
                      <i className={styles.iconDot}>↔</i> Distancia acumulada
                    </span>
                    <strong>{formatDistance(totalDistance)}</strong>
                    <p>Incluye todas las actividades sincronizadas o importadas.</p>
                  </article>
                  <article className={styles.statCard}>
                    <span className={styles.cardTopLabel}>
                      <i className={styles.iconDot}>◷</i> Tiempo entrenado
                    </span>
                    <strong>{formatDuration(totalDuration)}</strong>
                    <p>Ideal para vigilar volumen semanal, mensual y anual.</p>
                  </article>
                  <article className={styles.statCard}>
                    <span className={styles.cardTopLabel}>
                      <i className={styles.iconDot}>◍</i> Reparto
                    </span>
                    <strong>
                      {cyclingCount} bici · {runningCount} run
                    </strong>
                    <p>Relación actual entre tus sesiones de bici y carrera.</p>
                  </article>
                </section>

                <section className={styles.focusGrid}>
                  <article className={styles.todayCard}>
                    <div className={styles.todayCardHead}>
                      <p className={styles.eyebrow}>Entreno de hoy · {todayPlan.day}</p>
                      <span className={styles.todayFocusBadge}>{todayPlan.focus}</span>
                    </div>
                    <h3>
                      {todayStrength
                        ? todayStrength.title
                        : todayPlan.focus === "Cardio"
                          ? "Cardio en bici"
                          : "Descanso"}
                    </h3>

                    {todayStrength ? (
                      <>
                        <ol className={styles.todayExercises}>
                          {todayStrength.exercises.map((exercise) => {
                            const open = openExerciseId === exercise.id;
                            return (
                              <li key={exercise.id} className={styles.todayExerciseItem}>
                                <button
                                  type="button"
                                  className={`${styles.todayExercise} ${open ? styles.todayExerciseOpen : ""}`}
                                  aria-expanded={open}
                                  onClick={() => {
                                    setOpenExerciseId((current) =>
                                      current === exercise.id ? null : exercise.id,
                                    );
                                  }}
                                >
                                  <span className={styles.todayExerciseName}>{exercise.name}</span>
                                  <span className={styles.todayExerciseSets}>{exercise.sets}</span>
                                  <span className={styles.todayExerciseChevron} aria-hidden="true">
                                    {open ? "▾" : "▸"}
                                  </span>
                                </button>
                                {open ? (
                                  <div className={styles.exerciseDetail}>
                                    <div className={styles.exerciseDetailVisuals}>
                                      <figure className={styles.exerciseVisual}>
                                        <ExerciseAnimation pattern={exercise.pattern} />
                                        <figcaption>Movimiento</figcaption>
                                      </figure>
                                      <figure className={styles.exerciseVisual}>
                                        <MuscleMap muscles={exercise.muscles} />
                                        <figcaption>Músculos trabajados</figcaption>
                                      </figure>
                                    </div>
                                    <div className={styles.exerciseMuscleChips}>
                                      {exercise.muscles.map((muscle) => (
                                        <span key={muscle} className={styles.exerciseMuscleChip}>
                                          {MUSCLE_LABELS[muscle]}
                                        </span>
                                      ))}
                                    </div>
                                    <p className={styles.exerciseDetailNote}>{exercise.notes}</p>
                                  </div>
                                ) : null}
                              </li>
                            );
                          })}
                        </ol>
                        {todayPlan.sessions
                          .filter((session) => !session.label.toLowerCase().startsWith("fuerza"))
                          .map((session) => (
                            <p key={session.id} className={styles.todayCardio}>
                              🚴 {session.label}
                            </p>
                          ))}
                      </>
                    ) : (
                      <div className={styles.todayList}>
                        {todayPlan.sessions.map((session) => (
                          <p key={session.id}>
                            <span>•</span>
                            {session.label}
                          </p>
                        ))}
                      </div>
                    )}

                    <button
                      type="button"
                      className={styles.todayCta}
                      onClick={() => {
                        beginTabTransition(() => setActiveTab("plan"));
                      }}
                    >
                      {todayStrength ? "Abrir plan y registrar cargas →" : "Abrir plan semanal →"}
                    </button>
                  </article>

                  <article className={styles.weeklyCard}>
                    <p className={styles.eyebrow}>Retos Semanales</p>
                    {weeklyChallenges.length === 0 ? (
                      <p className={styles.weeklyEmpty}>
                        No hay retos semanales activos. Crea uno en la pestaña Retos.
                      </p>
                    ) : (
                      <div className={styles.weeklyList}>
                        {weeklyChallenges.slice(0, 4).map((challenge) => (
                          <div key={challenge.id} className={styles.weeklyItem}>
                            <div className={styles.weeklyHead}>
                              <strong>{challenge.name}</strong>
                              <span>
                                {Math.round(challenge.progressRatio * 100)}% · {challenge.xpEarned}/
                                {challenge.xpReward} XP
                              </span>
                            </div>
                            <p className={styles.weeklyDescription}>
                              {formatChallengeDescription(challenge)}
                            </p>
                            <div className={styles.progressTrack}>
                              <div
                                className={styles.progressFill}
                                style={{ width: `${Math.max(challenge.progressRatio * 100, 4)}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </article>

                  <article className={styles.goalCard}>
                    <p className={styles.eyebrow}>Objetivo Diario</p>
                    <h3>Minutos de hoy</h3>
                    <div className={styles.goalChartWrap}>
                      <svg viewBox="0 0 120 120" className={styles.goalChart} role="img" aria-label="Progreso diario de minutos">
                        <circle cx="60" cy="60" r="48" className={styles.goalTrack} />
                        <circle
                          cx="60"
                          cy="60"
                          r="48"
                          className={styles.goalProgress}
                          style={{ strokeDasharray: `${2 * Math.PI * 48}`, strokeDashoffset: `${2 * Math.PI * 48 * (1 - progressRatio)}` }}
                        />
                      </svg>
                      <div className={styles.goalCenter}>
                        <strong>{trainedTodayMinutes} min</strong>
                        <span>{dailyTargetMinutes > 0 ? `${Math.round(progressRatio * 100)}%` : "Descanso"}</span>
                      </div>
                    </div>
                    <p className={styles.goalText}>
                      {dailyTargetMinutes === 0
                        ? "Hoy es día de descanso."
                        : remainingMinutes > 0
                          ? `Te faltan ${remainingMinutes} min para llegar a 120 min.`
                          : "Objetivo de 120 min completado para hoy."}
                    </p>
                  </article>
                </section>

                {nutritionSummary ? (
                  <section className={styles.nutritionCard}>
                    <div className={styles.nutritionHead}>
                      <div>
                        <p className={styles.eyebrow}>Nutrición de hoy</p>
                        <h3>
                          {Math.round(nutritionSummary.kcal)} /{" "}
                          {Math.round(nutritionSummary.targetKcal)} kcal
                        </h3>
                        <p className={styles.nutritionRemaining}>
                          {nutritionSummary.kcal <= nutritionSummary.targetKcal
                            ? `Te quedan ${Math.round(nutritionSummary.targetKcal - nutritionSummary.kcal)} kcal · Agua ${nutritionSummary.glasses}/${nutritionSummary.waterGoalGlasses} vasos`
                            : `Pasado ${Math.round(nutritionSummary.kcal - nutritionSummary.targetKcal)} kcal · Agua ${nutritionSummary.glasses}/${nutritionSummary.waterGoalGlasses} vasos`}
                        </p>
                      </div>
                      <button
                        type="button"
                        className={styles.nutritionCta}
                        onClick={() => {
                          beginTabTransition(() => setActiveTab("nutricion"));
                        }}
                      >
                        Registrar comida →
                      </button>
                    </div>
                    <div className={styles.nutritionBars}>
                      {[
                        {
                          label: "Proteína",
                          current: nutritionSummary.proteinG,
                          target: nutritionSummary.proteinTargetG,
                        },
                        {
                          label: "Carbos",
                          current: nutritionSummary.carbsG,
                          target: nutritionSummary.carbsTargetG,
                        },
                        {
                          label: "Grasas",
                          current: nutritionSummary.fatG,
                          target: nutritionSummary.fatTargetG,
                        },
                      ].map((macro) => {
                        const ratio = macro.target > 0 ? macro.current / macro.target : 0;
                        return (
                          <div key={macro.label} className={styles.nutritionBar}>
                            <div className={styles.nutritionBarTop}>
                              <span>{macro.label}</span>
                              <strong>
                                {Math.round(macro.current)}/{Math.round(macro.target)} g
                              </strong>
                            </div>
                            <div className={styles.nutritionTrack}>
                              <div
                                className={styles.nutritionFill}
                                style={{ width: `${Math.min(ratio, 1) * 100}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                ) : null}

                <section className={styles.premiumQuickBar}>
                  <article className={styles.coachCard}>
                    <p className={styles.eyebrow}>Coach Premium</p>
                    <h3>Recomendación de hoy</h3>
                    <p>{coachTip}</p>
                    <div className={styles.coachMeta}>
                      <span>Estado: {premiumInsights.readinessLabel}</span>
                      <span>Racha: {premiumInsights.consistencyStreakDays} días</span>
                      <span>
                        Objetivo: {dailyTargetMinutes === 0 ? "Descanso" : `${trainedTodayMinutes}/${dailyTargetMinutes} min`}
                      </span>
                    </div>
                  </article>

                  <div className={styles.quickActions}>
                    <button
                      type="button"
                      className={styles.quickActionButton}
                      onClick={() => {
                        beginTabTransition(() => setActiveTab("sincronizar"));
                      }}
                    >
                      Sincronizar ahora
                    </button>
                    <button
                      type="button"
                      className={styles.quickActionButton}
                      onClick={() => {
                        beginTabTransition(() => setActiveTab("entrenos"));
                      }}
                    >
                      Ver actividades
                    </button>
                    <button
                      type="button"
                      className={styles.quickActionButton}
                      onClick={() => {
                        beginTabTransition(() => setActiveTab("plan"));
                      }}
                    >
                      Ajustar plan semanal
                    </button>
                    <button
                      type="button"
                      className={styles.quickActionButton}
                      onClick={() => {
                        beginTabTransition(() => setActiveTab("retos"));
                      }}
                    >
                      Gestionar retos
                    </button>
                  </div>
                </section>

                <section className={styles.levelPanel}>
                  <article className={styles.levelCard}>
                    <p className={styles.eyebrow}>Nivel de forma</p>
                    <div className={styles.levelHeader}>
                      <h3>{premiumInsights.fitnessLevel}</h3>
                      <strong>{premiumInsights.weeklyXp} XP</strong>
                    </div>
                    <div className={styles.levelTrack}>
                      <div
                        className={styles.levelFill}
                        style={{
                          width: `${Math.max(6, Math.round(premiumInsights.progressToNextLevel * 100))}%`,
                        }}
                      />
                    </div>
                    <p className={styles.levelHint}>
                      Próximo nivel: {premiumInsights.nextLevelXp} XP · progreso{" "}
                      {Math.round(premiumInsights.progressToNextLevel * 100)}%
                    </p>
                  </article>
                </section>

                <section className={styles.achievementsCard}>
                  <div className={styles.achievementsHead}>
                    <p className={styles.eyebrow}>Logros</p>
                    <span className={styles.achievementsCount}>
                      {unlockedAchievements}/{achievements.length} desbloqueados
                    </span>
                  </div>
                  <div className={styles.achievementsGrid}>
                    {achievements.map((badge) => (
                      <article
                        key={badge.id}
                        className={badge.unlocked ? styles.badgeUnlocked : styles.badgeLocked}
                        title={badge.detail}
                      >
                        <span className={styles.badgeIcon}>{badge.unlocked ? badge.icon : "🔒"}</span>
                        <div>
                          <strong>{badge.title}</strong>
                          <small>{badge.detail}</small>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>

                <AnalyticsPanel analytics={analytics} />
                <PremiumTrainingPanel analytics={premiumTrainingAnalytics} />

                <section className={styles.noteGrid}>
                  <article className={styles.noteCard}>
                    <h2>Resumen rápido</h2>
                    <p>
                      Desde aquí tienes una lectura clara de carga y evolución para ajustar tu semana
                      sin abrir varias pantallas.
                    </p>
                  </article>
                  <article className={styles.noteAccent}>
                    <h2>Premium insights</h2>
                    <div className={styles.premiumList}>
                      <p>
                        <span>⚡</span> Estado de forma: <strong>{premiumInsights.readinessLabel}</strong>
                      </p>
                      <p>
                        <span>🔥</span> Racha activa: <strong>{premiumInsights.consistencyStreakDays} día(s)</strong>
                      </p>
                      <p>
                        <span>⏱</span> Carga semanal: <strong>{formatMinutes(premiumInsights.weekTrainingMinutes)}</strong> ({formatLoadDelta(premiumInsights.loadDeltaRatio)} vs semana previa)
                      </p>
                      <p>
                        <span>📈</span> Proyección semanal: <strong>{premiumInsights.projectedWeekKm.toFixed(1)} km</strong>
                      </p>
                    </div>
                    <p>{premiumInsights.readinessReason}</p>
                  </article>
                </section>
              </>
            ) : null}

            {activeTab === "sincronizar" ? (
              <section className={styles.syncGrid}>
                <StravaPanel status={stravaStatus} initialMessage={stravaMessage} />
                <UploadForm />
              </section>
            ) : null}

            {activeTab === "entrenos" ? <ActivityDashboard activities={activities} /> : null}
            {activeTab === "retos" ? <ChallengePanel challenges={challenges} /> : null}
            {activeTab === "trayectos" ? (
              <RouteComparisonPanel activities={activities} routes={savedRoutes} />
            ) : null}
            {activeTab === "plan" ? <TrainingPlanPanel /> : null}
            {activeTab === "habitos" ? <HabitsPanel habits={habits} /> : null}
            {activeTab === "agenda" ? <AgendaPanel /> : null}
            {activeTab === "alcohol" ? <SobrietyChallengePanel /> : null}
            {activeTab === "peso" ? <WeightControlPanel /> : null}
            {activeTab === "nutricion" ? <NutritionPanel /> : null}
            {activeTab === "branding" ? (
              <BrandSettingsPanel
                value={brandSettings}
                onChange={setBrandSettings}
                onReset={() => setBrandSettings({ ...DEFAULT_BRAND_SETTINGS })}
              />
            ) : null}
          </section>
        </section>
      </div>

      <nav className={styles.mobileDock} aria-label="Navegacion rapida">
        {tabs.map((tab) => (
          <button
            key={`mobile-${tab.value}`}
            type="button"
            className={tab.value === activeTab ? styles.mobileTabActive : styles.mobileTab}
            onClick={() => {
              beginTabTransition(() => {
                setActiveTab(tab.value);
              });
            }}
            onMouseEnter={() => tabPrefetchers[tab.value]?.()}
            onFocus={() => tabPrefetchers[tab.value]?.()}
          >
            <span className={styles.tabIcon}>{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </nav>
    </>
  );
}
