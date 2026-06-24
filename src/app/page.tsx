import styles from "./page.module.css";
import { HomeTabsShell } from "@/components/home-tabs-shell";
import { getDistanceAnalytics, getPremiumInsights, getPremiumTrainingAnalytics } from "@/lib/analytics";
import {
  getActivitiesByDateRange,
  getActivitiesLite,
  getChallenges,
  getHabitsOverview,
  getSavedRoutes,
  syncStepHabitFromActivities,
} from "@/lib/db";
import { getStravaStatus } from "@/lib/strava";
import { getDailyQuote } from "@/lib/stoic-quotes";

export const dynamic = "force-dynamic";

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

function summariseStats() {
  const activities = getActivitiesLite();
  const recentActivities = getActivitiesByDateRange(null, null, 7);
  const streamFrom = new Date();
  streamFrom.setDate(streamFrom.getDate() - 180);
  const streamActivities = getActivitiesByDateRange(
    streamFrom.toISOString().slice(0, 10),
    null,
    260,
  );
  const totalDistance = activities.reduce(
    (sum, activity) => sum + (activity.distanceMeters ?? 0),
    0,
  );
  const totalDuration = activities.reduce(
    (sum, activity) => sum + (activity.durationSeconds ?? 0),
    0,
  );
  const cyclingCount = activities.filter((activity) => activity.sport === "cycling").length;
  const runningCount = activities.filter((activity) => activity.sport === "running").length;

  return {
    activities,
    recentActivities,
    streamActivities,
    totalDistance,
    totalDuration,
    cyclingCount,
    runningCount,
  };
}

function getStravaMessage(status: string | undefined): string | null {
  if (status === "connected") {
    return "Strava conectado. Ya puedes sincronizar tus actividades.";
  }

  if (status === "scope_error") {
    return "La autorizacion de Strava no incluyo activity:read_all. Vuelve a conectar aceptando ese permiso.";
  }

  if (status === "config_error") {
    return "Faltan las credenciales de Strava en .env.local.";
  }

  if (status === "access_denied") {
    return "Cancelaste la autorizacion de Strava.";
  }

  if (status === "state_error") {
    return "La autenticacion de Strava ha expirado o no es valida. Intentalo otra vez.";
  }

  if (status === "oauth_error") {
    return "No se pudo completar la conexion con Strava.";
  }

  return null;
}

function normaliseTab(value: string | undefined): HomeTab {
  if (value === "sincronizar") {
    return "sincronizar";
  }

  if (value === "entrenos") {
    return "entrenos";
  }

  if (value === "retos") {
    return "retos";
  }

  if (value === "trayectos") {
    return "trayectos";
  }

  if (value === "plan") {
    return "plan";
  }

  if (value === "habitos") {
    return "habitos";
  }

  if (value === "agenda") {
    return "agenda";
  }

  if (value === "alcohol") {
    return "alcohol";
  }

  if (value === "peso") {
    return "peso";
  }

  if (value === "nutricion") {
    return "nutricion";
  }

  if (value === "branding") {
    return "branding";
  }

  return "resumen";
}

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ strava?: string; tab?: string }>;
}) {
  const params = await searchParams;
  const activeTab = params.tab ? normaliseTab(params.tab) : params.strava ? "sincronizar" : "resumen";
  const {
    activities,
    recentActivities,
    streamActivities,
    totalDistance,
    totalDuration,
    cyclingCount,
    runningCount,
  } =
    summariseStats();
  const stravaStatus = getStravaStatus();
  const challenges = getChallenges();
  // Refleja en el habito de pasos los dias que alcanzan la distancia objetivo.
  syncStepHabitFromActivities();
  const habits = getHabitsOverview({ days: 365 });
  const savedRoutes = getSavedRoutes();
  const analytics = getDistanceAnalytics(activities);
  const premiumInsights = getPremiumInsights(activities);
  const premiumTrainingAnalytics = getPremiumTrainingAnalytics(activities, streamActivities);

  return (
    <main className={styles.page}>
      <div className={styles.shell}>
        <HomeTabsShell
          initialTab={activeTab}
          dailyQuote={getDailyQuote()}
          stravaMessage={getStravaMessage(params.strava)}
          stravaStatus={stravaStatus}
          activities={recentActivities}
          totalActivitiesCount={activities.length}
          challenges={challenges}
          habits={habits}
          savedRoutes={savedRoutes}
          analytics={analytics}
          premiumInsights={premiumInsights}
          premiumTrainingAnalytics={premiumTrainingAnalytics}
          totalDistance={totalDistance}
          totalDuration={totalDuration}
          cyclingCount={cyclingCount}
          runningCount={runningCount}
        />
      </div>
    </main>
  );
}
