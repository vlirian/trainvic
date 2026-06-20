import Link from "next/link";
import { notFound } from "next/navigation";

import styles from "./page.module.css";
import { ActivityDetailActions } from "@/components/activity-detail-actions";
import { ActivityInsights } from "@/components/activity-insights";
import { ActivityPhotosPanel } from "@/components/activity-photos-panel";
import { ActivityRouteAndCustomSegments } from "@/components/activity-route-and-custom-segments";
import { ActivityStreamsPanel } from "@/components/activity-streams-panel";
import { SegmentPanel } from "@/components/segment-panel";
import {
  getActivityById,
  getActivityPhotos,
  getCustomSegmentSummaries,
  getStravaSegmentSummariesForActivity,
} from "@/lib/db";
import { enrichStoredStravaActivityStreams } from "@/lib/strava";
import {
  formatDate,
  formatDistance,
  formatDuration,
  formatElevation,
  formatHeartRate,
  formatPower,
  formatSpeed,
  formatSport,
} from "@/lib/format";

export const dynamic = "force-dynamic";

type ActivityPageProps = {
  params: Promise<{ id: string }>;
};

export default async function ActivityPage({ params }: ActivityPageProps) {
  const { id } = await params;
  let activity = getActivityById(id);
  const googleMapsApiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? null;

  if (!activity) {
    notFound();
  }

  const elevationCount = activity.routePoints.filter(
    (point) => typeof point.elevation === "number" && Number.isFinite(point.elevation),
  ).length;

  if (activity.sourceFormat === "strava" && elevationCount < 2 && activity.routePoints.length > 1) {
    const enrichment = await enrichStoredStravaActivityStreams(activity.id);
    if (enrichment.updated) {
      const refreshed = getActivityById(id);
      if (refreshed) {
        activity = refreshed;
      }
    }
  }

  const isStravaActivity = activity.sourceFormat === "strava";
  const segments = getStravaSegmentSummariesForActivity(activity.id);
  const photos = getActivityPhotos(activity.id);
  const customSegments = getCustomSegmentSummaries().filter(
    (segment) => segment.sport === activity.sport,
  );

  return (
    <main className={styles.page}>
      <div className={styles.shell}>
        <Link href="/" className={styles.backLink}>
          Volver al dashboard
        </Link>
        <ActivityDetailActions activityId={activity.id} />

        <section className={styles.hero}>
          <div className={styles.heroCopy}>
            <span className={styles.sportBadge}>{formatSport(activity.sport)}</span>
            <h1>{activity.title}</h1>
            <p>
              Importado desde <strong>{activity.sourceFilename}</strong> el{" "}
              {formatDate(activity.startedAt)}.
            </p>
          </div>

          <div className={styles.heroStats}>
            <div>
              <span>Distancia</span>
              <strong>{formatDistance(activity.distanceMeters)}</strong>
            </div>
            <div>
              <span>Duración</span>
              <strong>{formatDuration(activity.durationSeconds)}</strong>
            </div>
            <div>
              <span>Ritmo / Velocidad</span>
              <strong>{formatSpeed(activity.avgSpeedMps, activity.sport)}</strong>
            </div>
            <div>
              <span>Desnivel</span>
              <strong>{formatElevation(activity.elevationGainMeters)}</strong>
            </div>
          </div>
        </section>

        <article className={styles.metricsCard}>
          <div className={styles.cardHeader}>
            <h2>Métricas</h2>
            <p>Resumen rápido del entreno guardado localmente en tu base de datos.</p>
          </div>

          <div className={styles.metricsGrid}>
            <div>
              <span>Deporte</span>
              <strong>{formatSport(activity.sport)}</strong>
            </div>
            <div>
              <span>Subtipo</span>
              <strong>{activity.subSport ?? "Sin dato"}</strong>
            </div>
            <div>
              <span>FC media</span>
              <strong>{formatHeartRate(activity.avgHeartRate)}</strong>
            </div>
            <div>
              <span>FC máxima</span>
              <strong>{formatHeartRate(activity.maxHeartRate)}</strong>
            </div>
            <div>
              <span>Potencia media</span>
              <strong>{formatPower(activity.avgPower)}</strong>
            </div>
            <div>
              <span>Potencia máxima</span>
              <strong>{formatPower(activity.maxPower)}</strong>
            </div>
            <div>
              <span>Velocidad máxima</span>
              <strong>{formatSpeed(activity.maxSpeedMps, "cycling")}</strong>
            </div>
            <div>
              <span>Calorías</span>
              <strong>{activity.calories ? Math.round(activity.calories) : "Sin dato"}</strong>
            </div>
          </div>
        </article>

        <section className={styles.contentGrid}>
          <ActivityRouteAndCustomSegments
            activity={activity}
            apiKey={googleMapsApiKey}
            initialSegments={customSegments}
          />
        </section>

        <ActivityStreamsPanel activity={activity} />

        <ActivityInsights activity={activity} />
        <SegmentPanel
          activityId={activity.id}
          isStravaActivity={isStravaActivity}
          initialSegments={segments}
          routePoints={activity.routePoints}
          activityTitle={activity.title}
          apiKey={googleMapsApiKey}
        />
        <ActivityPhotosPanel activityId={activity.id} initialPhotos={photos} />
      </div>
    </main>
  );
}
