"use client";

import { useMemo, useRef, useState, useTransition } from "react";

import styles from "./activity-route-and-custom-segments.module.css";
import { ActivityGoogleMap } from "@/components/activity-google-map";
import { ElevationProfile } from "@/components/elevation-profile";
import { formatDate, formatDistance, formatDuration } from "@/lib/format";
import type { ActivityRecord, CustomSegmentSummary } from "@/lib/types";

type Selection = {
  startIndex: number;
  endIndex: number;
};

type ActivityRouteAndCustomSegmentsProps = {
  activity: ActivityRecord;
  apiKey: string | null;
  initialSegments: CustomSegmentSummary[];
};

type CustomSegmentCreateApiResponse = {
  ok: true;
  kind: "created" | "duplicate";
  duplicateReason: "name" | "route" | "name_and_route" | null;
  message: string;
  segment: CustomSegmentSummary;
} | {
  error?: string;
};

function toRadians(value: number): number {
  return (value * Math.PI) / 180;
}

function haversineMeters(
  from: { lat: number; lon: number },
  to: { lat: number; lon: number },
): number {
  const radius = 6_371_000;
  const lat1 = toRadians(from.lat);
  const lat2 = toRadians(to.lat);
  const deltaLat = toRadians(to.lat - from.lat);
  const deltaLon = toRadians(to.lon - from.lon);
  const a =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLon / 2) ** 2;
  return radius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function metricsForSelection(activity: ActivityRecord, selection: Selection | null) {
  if (!selection || activity.routePoints.length < 2) {
    return {
      distanceMeters: null,
      durationSeconds: null,
      elevationGainMeters: null,
    };
  }

  const start = Math.max(0, Math.min(selection.startIndex, activity.routePoints.length - 1));
  const end = Math.max(0, Math.min(selection.endIndex, activity.routePoints.length - 1));

  if (end <= start) {
    return {
      distanceMeters: null,
      durationSeconds: null,
      elevationGainMeters: null,
    };
  }

  let distanceMeters = 0;
  let elevationGainMeters = 0;

  for (let index = start + 1; index <= end; index += 1) {
    const previous = activity.routePoints[index - 1];
    const current = activity.routePoints[index];
    distanceMeters += haversineMeters(
      { lat: previous.lat, lon: previous.lon },
      { lat: current.lat, lon: current.lon },
    );

    if (
      typeof current.elevation === "number" &&
      typeof previous.elevation === "number" &&
      current.elevation > previous.elevation
    ) {
      elevationGainMeters += current.elevation - previous.elevation;
    }
  }

  const startTs = activity.routePoints[start]?.timestamp
    ? new Date(activity.routePoints[start].timestamp as string).getTime()
    : null;
  const endTs = activity.routePoints[end]?.timestamp
    ? new Date(activity.routePoints[end].timestamp as string).getTime()
    : null;

  let durationSeconds: number | null = null;

  if (startTs !== null && endTs !== null && endTs > startTs) {
    durationSeconds = (endTs - startTs) / 1000;
  } else if (typeof activity.durationSeconds === "number" && activity.routePoints.length > 1) {
    durationSeconds =
      activity.durationSeconds * ((end - start) / (activity.routePoints.length - 1));
  }

  return {
    distanceMeters,
    durationSeconds,
    elevationGainMeters,
  };
}

export function ActivityRouteAndCustomSegments({
  activity,
  apiKey,
  initialSegments,
}: ActivityRouteAndCustomSegmentsProps) {
  const [selectionMode, setSelectionMode] = useState(false);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [segmentName, setSegmentName] = useState("");
  const [segments, setSegments] = useState(initialSegments);
  const [feedback, setFeedback] = useState(
    "Activa modo seleccion y marca inicio + fin en el mapa para crear un segmento personalizado.",
  );
  const [isPending, startTransition] = useTransition();
  const mapAnchorRef = useRef<HTMLDivElement | null>(null);
  const pointCount = activity.routePoints.length;

  const preview = useMemo(
    () => metricsForSelection(activity, selection),
    [activity, selection],
  );

  async function handleCreateSegment() {
    if (!selection) {
      setFeedback("Selecciona primero inicio y fin del tramo.");
      return;
    }

    const cleanName = segmentName.trim();
    if (!cleanName) {
      setFeedback("Pon un nombre al segmento.");
      return;
    }

    setFeedback("Creando segmento y calculando intentos...");

    try {
      const response = await fetch("/api/custom-segments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          activityId: activity.id,
          name: cleanName,
          startIndex: selection.startIndex,
          endIndex: selection.endIndex,
        }),
      });

      const payload = (await response.json()) as CustomSegmentCreateApiResponse | null;

      if (!response.ok) {
        setFeedback(
          payload && "error" in payload ? payload.error ?? "No se pudo crear el segmento." : "No se pudo crear el segmento.",
        );
        return;
      }

      if (payload && "kind" in payload && payload.kind === "duplicate") {
        setFeedback(payload.message);
        setSegments((previous) =>
          previous.some((segment) => segment.id === payload.segment.id)
            ? previous
            : [payload.segment, ...previous],
        );
        return;
      }

      if (payload && "segment" in payload) {
        setSegments((previous) => [payload.segment, ...previous]);
      }

      setFeedback(payload && "message" in payload ? payload.message : "Segmento creado con exito.");
      setSegmentName("");
      setSelectionMode(false);
      setSelection(null);
    } catch {
      setFeedback("Error de red al crear el segmento.");
    }
  }

  function ensureSelectionSeed() {
    if (pointCount < 2) {
      return;
    }

    if (selection) {
      return;
    }

    const start = Math.max(0, Math.floor(pointCount * 0.15));
    const end = Math.min(pointCount - 1, Math.max(start + 5, Math.floor(pointCount * 0.35)));
    setSelection({ startIndex: start, endIndex: end });
  }

  return (
    <article className={styles.card}>
      <div className={styles.header}>
        <h2>Ruta y segmentos personalizados</h2>
        <p>Selecciona tramo en mapa y compara tus tiempos en futuros entrenos.</p>
      </div>

      <div className={styles.mapSelectionLayout}>
        <div className={styles.mapColumn}>
          <div ref={mapAnchorRef}>
            <ActivityGoogleMap
              routePoints={activity.routePoints}
              title={activity.title}
              apiKey={apiKey}
              selectionMode={selectionMode}
              selectedSegment={selection}
              onSelectedSegmentChange={setSelection}
            />
          </div>
          <div className={styles.miniElevation}>
            <ElevationProfile
              routePoints={activity.routePoints}
              title="Altimetría del tramo seleccionado"
              startIndex={selection?.startIndex ?? null}
              endIndex={selection?.endIndex ?? null}
              emptyLabel="Selecciona un tramo en el mapa para ver su altimetría aquí."
              compact
            />
          </div>
        </div>

        <aside className={styles.selectionSidebar}>
          <div className={styles.builderTop}>
            <button
              type="button"
              className={selectionMode ? styles.activeButton : styles.ghostButton}
              onClick={() => {
                setSelectionMode((prev) => {
                  const next = !prev;
                  if (next) {
                    ensureSelectionSeed();
                  } else {
                    setSelection(null);
                  }
                  return next;
                });
              }}
            >
              {selectionMode ? "Desactivar selección" : "Seleccionar tramo en mapa"}
            </button>
            <input
              value={segmentName}
              onChange={(event) => setSegmentName(event.target.value)}
              placeholder="Nombre del segmento (ej. Subida final)"
              className={styles.input}
            />
            <button
              type="button"
              className={styles.createButton}
              disabled={isPending}
              onClick={() => {
                startTransition(() => {
                  void handleCreateSegment();
                });
              }}
            >
              {isPending ? "Guardando..." : "Crear segmento"}
            </button>
          </div>

          <div className={styles.preview}>
            <span>{selection ? `Puntos ${selection.startIndex} → ${selection.endIndex}` : "Sin tramo seleccionado"}</span>
            <span>{formatDistance(preview.distanceMeters)}</span>
            <span>{formatDuration(preview.durationSeconds)}</span>
            <span>{preview.elevationGainMeters ? `${Math.round(preview.elevationGainMeters)} m+` : "Sin desnivel"}</span>
          </div>

          <div className={styles.segmentGuide}>
            <p>
              {selectionMode
                ? "Paso 1: haz click cerca del inicio y del final en el mapa. Paso 2: ajusta fino con los controles del lateral."
                : "Activa selección para empezar a crear tu segmento."}
            </p>
            {selectionMode && selection ? (
              <p>
                Tramo seleccionado: punto {selection.startIndex} → {selection.endIndex}.
              </p>
            ) : null}
            {selectionMode && selection ? (
              <div className={styles.sliders}>
                <label>
                  Inicio ({selection.startIndex})
                  <input
                    type="range"
                    min={0}
                    max={Math.max(pointCount - 2, 0)}
                    value={selection.startIndex}
                    onChange={(event) => {
                      const nextStart = Number(event.target.value);
                      const safeEnd = Math.max(nextStart + 1, selection.endIndex);
                      setSelection({
                        startIndex: nextStart,
                        endIndex: Math.min(safeEnd, pointCount - 1),
                      });
                    }}
                  />
                </label>
                <label>
                  Final ({selection.endIndex})
                  <input
                    type="range"
                    min={1}
                    max={Math.max(pointCount - 1, 1)}
                    value={selection.endIndex}
                    onChange={(event) => {
                      const nextEnd = Number(event.target.value);
                      const safeStart = Math.min(selection.startIndex, nextEnd - 1);
                      setSelection({
                        startIndex: Math.max(0, safeStart),
                        endIndex: nextEnd,
                      });
                    }}
                  />
                </label>
              </div>
            ) : null}
          </div>
          <p className={styles.feedback}>{feedback}</p>
        </aside>
      </div>

      <ElevationProfile
        routePoints={activity.routePoints}
        title="Altimetría del entreno completo"
      />

      <div className={styles.segmentList}>
        <h3>Mis segmentos personalizados</h3>
        {segments.length === 0 ? (
          <p className={styles.empty}>Aun no hay segmentos creados.</p>
        ) : (
          segments.map((segment) => (
            <div key={segment.id} className={styles.segmentItem}>
              <div className={styles.segmentHead}>
                <strong>{segment.name}</strong>
                <span>{segment.attemptCount} intento(s)</span>
              </div>
              <div className={styles.segmentMeta}>
                <span>Mejor: {formatDuration(segment.bestDurationSeconds)}</span>
                <span>Ultimo: {formatDuration(segment.latestDurationSeconds)}</span>
                <span>
                  Fecha ultimo: {segment.latestStartedAt ? formatDate(segment.latestStartedAt) : "Sin dato"}
                </span>
              </div>
              {segment.attempts.find((attempt) => attempt.activityId === activity.id)?.startIndex !==
                null &&
              segment.attempts.find((attempt) => attempt.activityId === activity.id)?.endIndex !==
                null ? (
                <div className={styles.segmentActions}>
                  <button
                    type="button"
                    className={styles.focusButton}
                    onClick={() => {
                      const attempt = segment.attempts.find(
                        (item) => item.activityId === activity.id,
                      );
                      if (
                        !attempt ||
                        attempt.startIndex === null ||
                        attempt.endIndex === null
                      ) {
                        return;
                      }

                      setSelection({
                        startIndex: attempt.startIndex,
                        endIndex: attempt.endIndex,
                      });
                      setSelectionMode(false);
                      setFeedback(`Mostrando tramo de "${segment.name}" en el mapa.`);
                      mapAnchorRef.current?.scrollIntoView({
                        behavior: "smooth",
                        block: "start",
                      });
                    }}
                  >
                    Ver tramo en mapa
                  </button>
                </div>
              ) : null}
            </div>
          ))
        )}
      </div>
    </article>
  );
}
