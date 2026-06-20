"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { ActivityGoogleMap } from "@/components/activity-google-map";
import styles from "./segment-panel.module.css";
import { formatDate, formatDistance, formatDuration } from "@/lib/format";
import type { RoutePoint } from "@/lib/types";
import type { SegmentSummary } from "@/lib/types";

type SegmentPanelProps = {
  activityId: string;
  isStravaActivity: boolean;
  initialSegments: SegmentSummary[];
  routePoints: RoutePoint[];
  activityTitle: string;
  apiKey: string | null;
};

type SyncResponse = {
  importedEfforts: number;
  uniqueSegments: number;
  summaries: SegmentSummary[];
};

type CustomSegmentCreateApiResponse = {
  ok: true;
  kind: "created" | "duplicate";
  duplicateReason: "name" | "route" | "name_and_route" | null;
  message: string;
} | {
  error?: string;
};

function formatGrade(value: number | null): string {
  if (value === null) {
    return "Sin dato";
  }

  return `${value.toFixed(1)}%`;
}

function formatTime(seconds: number | null): string {
  return formatDuration(seconds);
}

function formatDelta(base: number | null, compared: number | null): string {
  if (base === null || compared === null) {
    return "Sin dato";
  }

  const diff = Math.round(compared - base);
  if (diff <= 0) {
    return "Mejor o igual";
  }

  return `+${diff}s`;
}

type AutoTopMode = "mixed" | "elevation";

function getAutoTopModeLabel(mode: AutoTopMode): string {
  return mode === "elevation" ? "desnivel" : "mixto";
}

function buildAutoSegmentName(segment: SegmentSummary): string {
  return `Auto · ${segment.name}`;
}

function getAutoTopReason(segment: SegmentSummary, mode: AutoTopMode): string {
  if (mode === "elevation") {
    return segment.elevationGainMeters
      ? `${Math.round(segment.elevationGainMeters)} m+ priorizados para captar las subidas más potentes del entreno.`
      : "Segmento elegido por combinación de subida útil y distancia recorrida.";
  }

  return "Seleccionado por equilibrio entre desnivel, longitud del tramo y rendimiento en esta actividad.";
}

function pickTopSegmentsForAuto(
  segments: SegmentSummary[],
  mode: AutoTopMode = "mixed",
): SegmentSummary[] {
  const withIndexes = segments.filter(
    (segment) =>
      segment.currentActivityStartIndex !== null && segment.currentActivityEndIndex !== null,
  );

  const ranked = [...withIndexes].sort((left, right) => {
    const leftScore =
      mode === "elevation"
        ? (left.elevationGainMeters ?? 0) * 0.9 + (left.distanceMeters ?? 0) / 1000 * 6
        : (left.elevationGainMeters ?? 0) * 0.45 +
          (left.distanceMeters ?? 0) / 1000 * 12 +
          (left.currentActivityBestTimeSeconds
            ? 1 / Math.max(left.currentActivityBestTimeSeconds, 1) * 1200
            : 0);
    const rightScore =
      mode === "elevation"
        ? (right.elevationGainMeters ?? 0) * 0.9 + (right.distanceMeters ?? 0) / 1000 * 6
        : (right.elevationGainMeters ?? 0) * 0.45 +
          (right.distanceMeters ?? 0) / 1000 * 12 +
          (right.currentActivityBestTimeSeconds
            ? 1 / Math.max(right.currentActivityBestTimeSeconds, 1) * 1200
            : 0);
    return rightScore - leftScore;
  });

  return ranked.slice(0, 3);
}

export function SegmentPanel({
  activityId,
  isStravaActivity,
  initialSegments,
  routePoints,
  activityTitle,
  apiKey,
}: SegmentPanelProps) {
  const router = useRouter();
  const [segments, setSegments] = useState(initialSegments);
  const [selectedSegment, setSelectedSegment] = useState<{
    startIndex: number;
    endIndex: number;
  } | null>(null);
  const [feedback, setFeedback] = useState(
    initialSegments.length > 0
      ? "Segmentos listos."
      : isStravaActivity
        ? "Sincroniza con Strava para traer segmentos, KOM y tus mejores tiempos."
        : "Esta actividad no viene de Strava, por ahora no tiene import de segmentos.",
  );
  const [isPending, startTransition] = useTransition();
  const [segmentSearch, setSegmentSearch] = useState("");
  const [sortMode, setSortMode] = useState<"best" | "latest" | "name">("best");
  const [customSegmentName, setCustomSegmentName] = useState("");
  const [isSavingCustom, setIsSavingCustom] = useState(false);
  const [isSavingAutoTop, setIsSavingAutoTop] = useState(false);
  const [autoTopPreviewOpen, setAutoTopPreviewOpen] = useState(false);
  const [autoTopMode, setAutoTopMode] = useState<AutoTopMode>("elevation");
  const mapAnchorRef = useRef<HTMLDivElement | null>(null);
  const hasSegments = segments.length > 0;
  const searchValue = segmentSearch.trim().toLowerCase();
  const visibleSegments = useMemo(() => {
    const filtered =
      searchValue.length === 0
        ? segments
        : segments.filter((segment) => segment.name.toLowerCase().includes(searchValue));

    const sorted = [...filtered];
    sorted.sort((left, right) => {
      if (sortMode === "name") {
        return left.name.localeCompare(right.name, "es");
      }
      if (sortMode === "latest") {
        const leftValue = left.latestTimeSeconds ?? Number.POSITIVE_INFINITY;
        const rightValue = right.latestTimeSeconds ?? Number.POSITIVE_INFINITY;
        return leftValue - rightValue;
      }
      const leftValue = left.bestTimeSeconds ?? Number.POSITIVE_INFINITY;
      const rightValue = right.bestTimeSeconds ?? Number.POSITIVE_INFINITY;
      return leftValue - rightValue;
    });
    return sorted;
  }, [searchValue, segments, sortMode]);

  const komDetectedCount = useMemo(
    () => segments.filter((segment) => segment.komTimeSeconds !== null).length,
    [segments],
  );
  const segmentWithBestCount = useMemo(
    () => segments.filter((segment) => segment.bestTimeSeconds !== null).length,
    [segments],
  );
  const autoTopCandidates = useMemo(
    () => pickTopSegmentsForAuto(segments, autoTopMode),
    [segments, autoTopMode],
  );

  function focusSegmentOnMap(
    segment: SegmentSummary,
    options: { scroll?: boolean; prefillName?: boolean } = {},
  ) {
    if (
      segment.currentActivityStartIndex === null ||
      segment.currentActivityEndIndex === null
    ) {
      return;
    }

    setSelectedSegment({
      startIndex: segment.currentActivityStartIndex,
      endIndex: segment.currentActivityEndIndex,
    });

    if (options.prefillName) {
      setCustomSegmentName(`Personal · ${segment.name}`);
    }

    if (options.scroll ?? true) {
      mapAnchorRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  }

  function openAutoTopPreview() {
    if (autoTopCandidates.length === 0) {
      setFeedback("No hay tramos válidos en esta actividad para crear segmentos automáticos.");
      return;
    }

    setAutoTopPreviewOpen(true);
    focusSegmentOnMap(autoTopCandidates[0], { scroll: false });
    setFeedback(
      `Revisa los ${autoTopCandidates.length} segmentos propuestos antes de confirmarlos.`,
    );
  }

  async function handleSync() {
    setFeedback("Sincronizando segmentos desde Strava...");

    try {
      const response = await fetch("/api/strava/segments/sync", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ activityId }),
      });

      const payload = (await response.json()) as SyncResponse | { error?: string };

      if (!response.ok) {
        setFeedback("error" in payload ? payload.error ?? "No se pudo sincronizar." : "No se pudo sincronizar.");
        return;
      }

      const success = payload as SyncResponse;
      setSegments(success.summaries);
      const komCount = success.summaries.filter((segment) => segment.komTimeSeconds !== null).length;
      const bestCount = success.summaries.filter((segment) => segment.bestTimeSeconds !== null).length;
      setFeedback(
        `${success.importedEfforts} esfuerzos importados en ${success.uniqueSegments} segmentos · KOM: ${komCount} · tus mejores: ${bestCount}.`,
      );
      router.refresh();
    } catch {
      setFeedback("Error de red al sincronizar segmentos.");
    }
  }

  async function handleCreateCustomFromSelection() {
    if (!selectedSegment) {
      setFeedback("Primero selecciona un tramo de segmento en el mapa.");
      return;
    }

    const cleanName = customSegmentName.trim();
    if (!cleanName) {
      setFeedback("Pon un nombre para el segmento personalizado.");
      return;
    }

    setIsSavingCustom(true);
    setFeedback("Guardando segmento personalizado...");

    try {
      const response = await fetch("/api/custom-segments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          activityId,
          name: cleanName,
          startIndex: selectedSegment.startIndex,
          endIndex: selectedSegment.endIndex,
        }),
      });

      const payload = (await response.json()) as CustomSegmentCreateApiResponse;

      if (!response.ok) {
        setFeedback(
          "error" in payload ? payload.error ?? "No se pudo guardar el segmento personalizado." : "No se pudo guardar el segmento personalizado.",
        );
        return;
      }

      if (!("kind" in payload)) {
        setFeedback("Respuesta invalida al guardar el segmento.");
        return;
      }

      if (payload.kind === "duplicate") {
        setFeedback(payload.message);
        return;
      }

      setFeedback(payload.message);
      setCustomSegmentName("");
      router.refresh();
    } catch {
      setFeedback("Error de red al guardar segmento personalizado.");
    } finally {
      setIsSavingCustom(false);
    }
  }

  async function handleCreateAutoTopSegments() {
    const topCandidates = pickTopSegmentsForAuto(segments, autoTopMode);
    if (topCandidates.length === 0) {
      setFeedback("No hay tramos válidos en esta actividad para crear segmentos automáticos.");
      return;
    }

    setIsSavingAutoTop(true);
    setFeedback("Creando 3 segmentos top automáticamente...");

    let created = 0;
    let duplicates = 0;

    try {
      for (const segment of topCandidates) {
        const response = await fetch("/api/custom-segments", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            activityId,
            name: buildAutoSegmentName(segment),
            startIndex: segment.currentActivityStartIndex,
            endIndex: segment.currentActivityEndIndex,
          }),
        });

        const payload = (await response.json().catch(() => null)) as CustomSegmentCreateApiResponse | null;

        if (!response.ok) {
          continue;
        }

        if (payload && "kind" in payload && payload.kind === "duplicate") {
          duplicates += 1;
          continue;
        }

        if (payload && "kind" in payload && payload.kind === "created") {
          created += 1;
        }
      }

      setFeedback(
        `${created} segmento(s) top creados${duplicates > 0 ? ` · ${duplicates} omitido(s) por duplicado` : ""}.`,
      );
      router.refresh();
    } catch {
      setFeedback("No se pudieron crear los segmentos top automáticamente.");
    } finally {
      setIsSavingAutoTop(false);
    }
  }

  return (
    <section className={styles.panel}>
      <div className={styles.header}>
        <div>
          <p className={styles.eyebrow}>Segmentos</p>
          <h2>KOM, mejor y ultimo tiempo</h2>
        </div>
        {isStravaActivity ? (
          <button
            type="button"
            className={styles.syncButton}
            disabled={isPending}
            onClick={() => {
              startTransition(() => {
                void handleSync();
              });
            }}
          >
            {isPending
              ? "Sincronizando..."
              : hasSegments
                ? "Actualizar segmentos Strava"
                : "Importar segmentos de Strava"}
          </button>
        ) : null}
      </div>

      <div className={styles.steps}>
        <div className={styles.step}>
          <strong>1</strong>
          <span>{hasSegments ? "Importación realizada" : "Importa desde Strava"}</span>
        </div>
        <div className={styles.step}>
          <strong>2</strong>
          <span>{hasSegments ? "Elige un segmento" : "Espera los segmentos"}</span>
        </div>
        <div className={styles.step}>
          <strong>3</strong>
          <span>{selectedSegment ? "Tramo mostrado en el mapa" : "Pulsa “Ver tramo en mapa”"}</span>
        </div>
      </div>

      <p className={styles.feedback}>{feedback}</p>
      {segments.length > 0 ? (
        <div className={styles.syncSummary}>
          <span className={styles.summaryChip}>Segmentos: {segments.length}</span>
          <span className={styles.summaryChip}>Con KOM: {komDetectedCount}</span>
          <span className={styles.summaryChip}>Con marca personal: {segmentWithBestCount}</span>
        </div>
      ) : null}

      {segments.length === 0 ? (
        <div className={styles.empty}>
          <h3>Aun no hay segmentos cargados</h3>
          <p>
            Pulsa importar para traer los segmentos de Strava de este entreno y comparar tiempos.
          </p>
        </div>
      ) : (
        <div className={styles.list}>
          <div className={styles.controls}>
            <input
              type="search"
              className={styles.searchInput}
              placeholder="Buscar segmento por nombre"
              value={segmentSearch}
              onChange={(event) => setSegmentSearch(event.target.value)}
            />
            <select
              className={styles.sortSelect}
              value={sortMode}
              onChange={(event) => setSortMode(event.target.value as "best" | "latest" | "name")}
            >
              <option value="best">Ordenar por mejor tiempo</option>
              <option value="latest">Ordenar por último tiempo</option>
              <option value="name">Ordenar por nombre</option>
            </select>
            <select
              className={styles.sortSelect}
              value={autoTopMode}
              onChange={(event) => setAutoTopMode(event.target.value as AutoTopMode)}
            >
              <option value="elevation">Top por desnivel</option>
              <option value="mixed">Top mixto</option>
            </select>
            <button
              type="button"
              className={styles.autoTopButton}
              disabled={isSavingAutoTop || isPending || segments.length === 0}
              onClick={openAutoTopPreview}
            >
              {isSavingAutoTop ? "Creando top..." : "Previsualizar top 3"}
            </button>
          </div>
          {autoTopPreviewOpen ? (
            <div className={styles.autoTopPreview}>
              <div className={styles.autoTopPreviewHeader}>
                <div>
                  <p className={styles.autoTopEyebrow}>Confirmación previa</p>
                  <h4>Estos son los {autoTopCandidates.length} segmentos que se van a crear</h4>
                </div>
                <span className={styles.autoTopModeChip}>
                  Modo {getAutoTopModeLabel(autoTopMode)}
                </span>
              </div>
              <p className={styles.autoTopIntro}>
                No se crea nada todavía. Puedes revisar cada tramo en el mapa y luego confirmar.
              </p>
              {autoTopCandidates.length === 0 ? (
                <p>No hay candidatos válidos para creación automática en esta actividad.</p>
              ) : (
                <div className={styles.autoTopList}>
                  {autoTopCandidates.map((segment, index) => (
                    <article key={segment.segmentId} className={styles.autoTopItem}>
                      <div className={styles.autoTopItemHead}>
                        <span className={styles.autoTopRank}>#{index + 1}</span>
                        <div className={styles.autoTopTitleBlock}>
                          <strong>{buildAutoSegmentName(segment)}</strong>
                          <small>{getAutoTopReason(segment, autoTopMode)}</small>
                        </div>
                        <button
                          type="button"
                          className={styles.previewMapButton}
                          onClick={() => {
                            focusSegmentOnMap(segment);
                          }}
                        >
                          Ver en mapa
                        </button>
                      </div>

                      <div className={styles.autoTopMetrics}>
                        <span>{formatDistance(segment.distanceMeters)}</span>
                        <span>
                          {segment.elevationGainMeters
                            ? `${Math.round(segment.elevationGainMeters)} m+`
                            : "Sin desnivel"}
                        </span>
                        <span>{formatDuration(segment.currentActivityBestTimeSeconds)}</span>
                        <span>
                          {segment.komTimeSeconds !== null
                            ? `KOM ${formatDuration(segment.komTimeSeconds)}`
                            : "KOM sin dato"}
                        </span>
                      </div>
                    </article>
                  ))}
                </div>
              )}
              <div className={styles.autoTopActions}>
                <button
                  type="button"
                  className={styles.previewCancelButton}
                  onClick={() => {
                    setAutoTopPreviewOpen(false);
                    setFeedback("Creación automática cancelada.");
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  className={styles.previewConfirmButton}
                  disabled={isSavingAutoTop || autoTopCandidates.length === 0}
                  onClick={() => {
                    setAutoTopPreviewOpen(false);
                    void handleCreateAutoTopSegments();
                  }}
                >
                  Confirmar y crear top 3
                </button>
              </div>
            </div>
          ) : null}
          <div className={styles.mapCard}>
            <div ref={mapAnchorRef}>
              <ActivityGoogleMap
                routePoints={routePoints}
                title={activityTitle}
                apiKey={apiKey}
                selectedSegment={selectedSegment}
              />
            </div>
          </div>
          <div className={styles.customBuilder}>
            <h3>Crear segmento personalizado desde tramo</h3>
            <p>
              Usa “Ver tramo en mapa” en cualquier segmento y guárdalo aquí para reutilizarlo en tus próximas actividades.
            </p>
            <div className={styles.customBuilderRow}>
              <input
                type="text"
                className={styles.searchInput}
                placeholder="Nombre del segmento personalizado"
                value={customSegmentName}
                onChange={(event) => setCustomSegmentName(event.target.value)}
              />
              <button
                type="button"
                className={styles.mapButton}
                disabled={!selectedSegment || isSavingCustom}
                onClick={() => {
                  void handleCreateCustomFromSelection();
                }}
              >
                {isSavingCustom ? "Guardando..." : "Guardar segmento"}
              </button>
            </div>
            <small className={styles.builderHint}>
              {selectedSegment
                ? `Tramo activo: punto ${selectedSegment.startIndex} → ${selectedSegment.endIndex}`
                : "No hay tramo activo seleccionado."}
            </small>
          </div>
          {visibleSegments.map((segment) => (
            <article key={segment.segmentId} className={styles.card}>
              <div className={styles.cardHead}>
                <h3>{segment.name}</h3>
                <span>{segment.attemptCount} intento(s)</span>
              </div>

              <div className={styles.meta}>
                <span>{formatDistance(segment.distanceMeters)}</span>
                <span>Desnivel: {segment.elevationGainMeters ? `${Math.round(segment.elevationGainMeters)} m+` : "Sin dato"}</span>
                <span>Media: {formatGrade(segment.averageGrade)}</span>
                <span>Max: {formatGrade(segment.maxGrade)}</span>
              </div>

              <div className={styles.metrics}>
                <div>
                  <span>KOM</span>
                  <strong>{formatTime(segment.komTimeSeconds)}</strong>
                  <small>{segment.komAthleteName ?? "Sin nombre"}</small>
                </div>
                <div>
                  <span>Tu mejor</span>
                  <strong>{formatTime(segment.bestTimeSeconds)}</strong>
                  <small>Histórico</small>
                </div>
                <div>
                  <span>Tu último</span>
                  <strong>{formatTime(segment.latestTimeSeconds)}</strong>
                  <small>
                    {segment.latestEffortAt ? formatDate(segment.latestEffortAt) : "Sin fecha"}
                  </small>
                </div>
                <div>
                  <span>En esta actividad</span>
                  <strong>{formatTime(segment.currentActivityBestTimeSeconds)}</strong>
                  <small>
                    {formatDelta(segment.bestTimeSeconds, segment.currentActivityBestTimeSeconds)}
                  </small>
                </div>
              </div>

              {segment.currentActivityStartIndex !== null &&
              segment.currentActivityEndIndex !== null ? (
                <div className={styles.cardActions}>
                  <button
                  type="button"
                  className={styles.mapButton}
                  onClick={() => {
                      focusSegmentOnMap(segment, { prefillName: true });
                    }}
                  >
                    Ver tramo en mapa
                  </button>
                </div>
              ) : null}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
