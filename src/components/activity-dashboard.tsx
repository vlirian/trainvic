"use client";

import Link from "next/link";
import { startTransition, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";

import styles from "@/app/page.module.css";
import { DeleteActivityButton } from "@/components/delete-activity-button";
import { addImportedWorkoutToPlan, toDateKey } from "@/lib/plan-bridge";
import {
  formatDate,
  formatDistance,
  formatDuration,
  formatElevation,
  formatSourceFormat,
  formatSport,
} from "@/lib/format";
import type { ActivityRecord } from "@/lib/types";

type ActivityDashboardProps = {
  activities: ActivityRecord[];
};

type FilterValue = "all" | ActivityRecord["sport"];
type SortKey = "sport" | "date" | "title" | "duration" | "distance" | "elevation";
type SortDirection = "asc" | "desc";
type SortPreset =
  | "date_desc"
  | "date_asc"
  | "distance_desc"
  | "distance_asc"
  | "duration_desc"
  | "duration_asc"
  | "elevation_desc"
  | "elevation_asc"
  | "title_asc"
  | "title_desc";

const filterLabels: Record<FilterValue, string> = {
  all: "Todos",
  cycling: "Bici",
  running: "Running",
  other: "Otros",
};

const INITIAL_VISIBLE_ACTIVITIES = 12;
const LOAD_MORE_STEP = 12;
const VIRTUALIZE_MIN_ROWS = 120;
const ROW_HEIGHT = 62;
const ROW_OVERSCAN = 8;

function toSortPreset(key: SortKey, direction: SortDirection): SortPreset | "" {
  if (key === "date") {
    return direction === "desc" ? "date_desc" : "date_asc";
  }
  if (key === "distance") {
    return direction === "desc" ? "distance_desc" : "distance_asc";
  }
  if (key === "duration") {
    return direction === "desc" ? "duration_desc" : "duration_asc";
  }
  if (key === "elevation") {
    return direction === "desc" ? "elevation_desc" : "elevation_asc";
  }
  if (key === "title") {
    return direction === "desc" ? "title_desc" : "title_asc";
  }
  return "";
}

export function ActivityDashboard({ activities }: ActivityDashboardProps) {
  const [filter, setFilter] = useState<FilterValue>("all");
  const [searchText, setSearchText] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [queryResultActivities, setQueryResultActivities] = useState<ActivityRecord[] | null>(null);
  const [queryFeedback, setQueryFeedback] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [deletedIds, setDeletedIds] = useState<Record<string, boolean>>({});
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_ACTIVITIES);
  const [planTargetDate, setPlanTargetDate] = useState(() => toDateKey(new Date()));
  const [sortKey, setSortKey] = useState<SortKey>("date");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(560);
  const deferredSearchText = useDeferredValue(searchText);
  const tableViewportRef = useRef<HTMLDivElement | null>(null);
  const search = deferredSearchText.trim().toLowerCase();
  const baseActivities = useMemo(
    () => queryResultActivities ?? activities,
    [activities, queryResultActivities],
  );
  const activeActivities = useMemo(
    () => baseActivities.filter((activity) => !deletedIds[activity.id]),
    [baseActivities, deletedIds],
  );
  const filteredActivities = useMemo(
    () =>
      filter === "all"
        ? activeActivities
        : activeActivities.filter((activity) => activity.sport === filter),
    [activeActivities, filter],
  );
  const visibleActivities = useMemo(
    () =>
      search.length === 0
        ? filteredActivities
        : filteredActivities.filter((activity) => activity.title.toLowerCase().includes(search)),
    [filteredActivities, search],
  );
  const sortedActivities = useMemo(() => {
    const list = [...visibleActivities];
    list.sort((left, right) => {
      const direction = sortDirection === "asc" ? 1 : -1;
      if (sortKey === "sport") {
        return formatSport(left.sport).localeCompare(formatSport(right.sport), "es") * direction;
      }
      if (sortKey === "date") {
        return (new Date(left.startedAt).getTime() - new Date(right.startedAt).getTime()) * direction;
      }
      if (sortKey === "title") {
        return left.title.localeCompare(right.title, "es") * direction;
      }
      if (sortKey === "duration") {
        return ((left.durationSeconds ?? 0) - (right.durationSeconds ?? 0)) * direction;
      }
      if (sortKey === "distance") {
        return ((left.distanceMeters ?? 0) - (right.distanceMeters ?? 0)) * direction;
      }
      return ((left.elevationGainMeters ?? 0) - (right.elevationGainMeters ?? 0)) * direction;
    });
    return list;
  }, [visibleActivities, sortDirection, sortKey]);
  const activitiesToRender = sortedActivities.slice(0, visibleCount);
  const hasMoreActivities = visibleActivities.length > visibleCount;
  const shouldVirtualize = activitiesToRender.length >= VIRTUALIZE_MIN_ROWS;
  const totalRows = activitiesToRender.length;
  const startIndex = shouldVirtualize
    ? Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - ROW_OVERSCAN)
    : 0;
  const endIndex = shouldVirtualize
    ? Math.min(
        totalRows,
        Math.ceil((scrollTop + viewportHeight) / ROW_HEIGHT) + ROW_OVERSCAN,
      )
    : totalRows;
  const computedVirtualRows = shouldVirtualize
    ? activitiesToRender.slice(startIndex, endIndex)
    : activitiesToRender;
  const virtualRows = computedVirtualRows.length > 0 ? computedVirtualRows : activitiesToRender;
  const topSpacerHeight = shouldVirtualize ? startIndex * ROW_HEIGHT : 0;
  const bottomSpacerHeight = shouldVirtualize ? (totalRows - endIndex) * ROW_HEIGHT : 0;

  function formatShortDate(value: string): string {
    return new Intl.DateTimeFormat("es-ES", {
      weekday: "short",
      day: "numeric",
      month: "numeric",
      year: "numeric",
    }).format(new Date(value));
  }

  function toggleSort(nextKey: SortKey) {
    if (sortKey === nextKey) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
      return;
    }
    setSortKey(nextKey);
    setSortDirection(nextKey === "date" ? "desc" : "asc");
  }

  function applySortPreset(preset: SortPreset) {
    if (preset === "date_desc") {
      setSortKey("date");
      setSortDirection("desc");
      return;
    }
    if (preset === "date_asc") {
      setSortKey("date");
      setSortDirection("asc");
      return;
    }
    if (preset === "distance_desc") {
      setSortKey("distance");
      setSortDirection("desc");
      return;
    }
    if (preset === "distance_asc") {
      setSortKey("distance");
      setSortDirection("asc");
      return;
    }
    if (preset === "duration_desc") {
      setSortKey("duration");
      setSortDirection("desc");
      return;
    }
    if (preset === "duration_asc") {
      setSortKey("duration");
      setSortDirection("asc");
      return;
    }
    if (preset === "elevation_desc") {
      setSortKey("elevation");
      setSortDirection("desc");
      return;
    }
    if (preset === "elevation_asc") {
      setSortKey("elevation");
      setSortDirection("asc");
      return;
    }
    if (preset === "title_desc") {
      setSortKey("title");
      setSortDirection("desc");
      return;
    }
    setSortKey("title");
    setSortDirection("asc");
  }

  useEffect(() => {
    setVisibleCount(INITIAL_VISIBLE_ACTIVITIES);
    setScrollTop(0);
    if (tableViewportRef.current) {
      tableViewportRef.current.scrollTo({ top: 0, behavior: "auto" });
    }
  }, [filter, search, dateFrom, dateTo, queryResultActivities]);

  useEffect(() => {
    const node = tableViewportRef.current;
    if (!node) {
      return;
    }

    const recalc = () => {
      const nextHeight = Math.max(320, node.clientHeight || 0);
      setViewportHeight(nextHeight);
    };

    recalc();
    window.addEventListener("resize", recalc);
    return () => window.removeEventListener("resize", recalc);
  }, [visibleActivities.length]);

  async function handleSearchByDate() {
    if (!dateFrom && !dateTo) {
      setQueryFeedback("Selecciona al menos una fecha.");
      return;
    }

    if (dateFrom && dateTo && dateFrom > dateTo) {
      setQueryFeedback("La fecha inicial no puede ser posterior a la final.");
      return;
    }

    setIsSearching(true);
    setQueryFeedback("Buscando entrenos por fecha...");

    try {
      const params = new URLSearchParams();
      if (dateFrom) {
        params.set("from", dateFrom);
      }
      if (dateTo) {
        params.set("to", dateTo);
      }
      params.set("limit", "500");

      const response = await fetch(`/api/activities/search?${params.toString()}`);
      const payload = (await response.json()) as
        | { count: number; activities: ActivityRecord[]; error?: string }
        | { error?: string };

      if (!response.ok) {
        setQueryFeedback("error" in payload ? payload.error ?? "No se pudo buscar." : "No se pudo buscar.");
        return;
      }

      const list = (payload as { count: number; activities: ActivityRecord[] }).activities;
      startTransition(() => {
        setQueryResultActivities(list);
        setQueryFeedback(`${list.length} entreno(s) en el rango seleccionado.`);
      });
    } catch {
      setQueryFeedback("Error de red al buscar por fecha.");
    } finally {
      setIsSearching(false);
    }
  }

  function resetToRecent() {
    startTransition(() => {
      setQueryResultActivities(null);
      setDateFrom("");
      setDateTo("");
      setSearchText("");
      setFilter("all");
      setSortKey("date");
      setSortDirection("desc");
      setQueryFeedback("Mostrando de nuevo los últimos 7 entrenos.");
    });
  }

  function sendActivityToPlan(activity: ActivityRecord) {
    const minutes =
      typeof activity.durationSeconds === "number" && activity.durationSeconds > 0
        ? Math.max(1, Math.round(activity.durationSeconds / 60))
        : null;
    const km =
      typeof activity.distanceMeters === "number" && activity.distanceMeters > 0
        ? Number((activity.distanceMeters / 1000).toFixed(1))
        : null;
    const targetType = minutes ? "duration" : "distance";
    const targetValue = minutes ?? km ?? null;
    const result = addImportedWorkoutToPlan({
      dateKey: planTargetDate,
      name: activity.title,
      cardioTargetType: targetType,
      cardioTargetValue: targetValue,
      notes: `Importado desde entrenos (${formatDate(activity.startedAt)} · ${formatSourceFormat(activity.sourceFormat)}).`,
    });

    if (!result.ok) {
      setQueryFeedback(result.error);
      return;
    }

    setQueryFeedback(`Entreno enviado al plan del ${result.dateKey}.`);
  }

  return (
    <section className={styles.section}>
      <div className={styles.sectionHeader}>
        <div>
          <p className={styles.eyebrow}>Historial</p>
          <h2>Actividades importadas (últimas 7)</h2>
        </div>
        <div className={styles.sectionTools}>
          <div className={styles.filters}>
            {(Object.keys(filterLabels) as FilterValue[]).map((value) => (
              <button
                key={value}
                type="button"
                className={value === filter ? styles.filterActive : styles.filterButton}
                onClick={() => setFilter(value)}
              >
                {filterLabels[value]}
              </button>
            ))}
          </div>
          <input
            type="search"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            placeholder="Buscar entreno por nombre"
            className={styles.searchInput}
          />
          <select
            className={styles.activitySortSelect}
            value={toSortPreset(sortKey, sortDirection)}
            onChange={(event) => applySortPreset(event.target.value as SortPreset)}
          >
            <option value="date_desc">Más reciente</option>
            <option value="date_asc">Más antiguo</option>
            <option value="distance_desc">Más distancia</option>
            <option value="distance_asc">Menos distancia</option>
            <option value="duration_desc">Más tiempo</option>
            <option value="duration_asc">Menos tiempo</option>
            <option value="elevation_desc">Más desnivel</option>
            <option value="elevation_asc">Menos desnivel</option>
            <option value="title_asc">Título A-Z</option>
            <option value="title_desc">Título Z-A</option>
          </select>
          <div className={styles.dateRangeTools}>
            <input
              type="date"
              value={planTargetDate}
              onChange={(event) => setPlanTargetDate(event.target.value)}
              className={styles.dateInput}
              title="Fecha para enviar entrenos al plan semanal"
            />
            <input
              type="date"
              value={dateFrom}
              onChange={(event) => setDateFrom(event.target.value)}
              className={styles.dateInput}
            />
            <input
              type="date"
              value={dateTo}
              onChange={(event) => setDateTo(event.target.value)}
              className={styles.dateInput}
            />
            <button
              type="button"
              className={styles.secondaryAction}
              disabled={isSearching}
              onClick={() => {
                void handleSearchByDate();
              }}
            >
              {isSearching ? "Buscando..." : "Buscar por fecha"}
            </button>
            <button type="button" className={styles.ghostAction} onClick={resetToRecent}>
              Últimos 7
            </button>
          </div>
        </div>
      </div>

      {queryFeedback ? <p className={styles.helperText}>{queryFeedback}</p> : null}

      {visibleActivities.length === 0 ? (
        <div className={styles.emptyState}>
          <h3>Aún no hay actividades en este filtro</h3>
          <p>
            Importa tu primer archivo de Garmin y aquí aparecerán tus salidas de bici,
            carreras y cualquier otro entreno que quieras conservar en tu propia app.
          </p>
        </div>
      ) : (
        <div
          ref={tableViewportRef}
          className={styles.activitiesTableWrap}
          onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
        >
          <table className={styles.activitiesTable}>
            <thead>
              <tr>
                <th>
                  <button type="button" className={styles.tableSortButton} onClick={() => toggleSort("sport")}>
                    Deporte
                  </button>
                </th>
                <th>
                  <button type="button" className={styles.tableSortButton} onClick={() => toggleSort("date")}>
                    Fecha
                  </button>
                </th>
                <th>
                  <button type="button" className={styles.tableSortButton} onClick={() => toggleSort("title")}>
                    Título
                  </button>
                </th>
                <th>
                  <button type="button" className={styles.tableSortButton} onClick={() => toggleSort("duration")}>
                    Tiempo
                  </button>
                </th>
                <th>
                  <button type="button" className={styles.tableSortButton} onClick={() => toggleSort("distance")}>
                    Distancia
                  </button>
                </th>
                <th>
                  <button type="button" className={styles.tableSortButton} onClick={() => toggleSort("elevation")}>
                    Desnivel
                  </button>
                </th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {topSpacerHeight > 0 ? (
                <tr aria-hidden="true">
                  <td colSpan={7} style={{ height: `${topSpacerHeight}px`, padding: 0, border: 0 }} />
                </tr>
              ) : null}
              {virtualRows.map((activity) => (
                <tr key={activity.id}>
                  <td>{formatSport(activity.sport)}</td>
                  <td>{formatShortDate(activity.startedAt)}</td>
                  <td className={styles.activityTitleCell}>
                    <Link href={`/activity/${activity.id}`} className={styles.activityTitleLink}>
                      {activity.title}
                    </Link>
                    <small>{formatSourceFormat(activity.sourceFormat)}</small>
                  </td>
                  <td>{formatDuration(activity.durationSeconds)}</td>
                  <td>{formatDistance(activity.distanceMeters)}</td>
                  <td>{formatElevation(activity.elevationGainMeters)}</td>
                  <td>
                    <div className={styles.tableActions}>
                      <Link href={`/activity/${activity.id}`} className={styles.tableActionLink}>
                        Ver
                      </Link>
                      <button
                        type="button"
                        className={styles.tableActionLink}
                        onClick={() => sendActivityToPlan(activity)}
                      >
                        Enviar plan
                      </button>
                      <DeleteActivityButton
                        activityId={activity.id}
                        compact
                        onDeleted={() => {
                          setDeletedIds((prev) => ({ ...prev, [activity.id]: true }));
                        }}
                      />
                    </div>
                  </td>
                </tr>
              ))}
              {bottomSpacerHeight > 0 ? (
                <tr aria-hidden="true">
                  <td colSpan={7} style={{ height: `${bottomSpacerHeight}px`, padding: 0, border: 0 }} />
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      )}

      {hasMoreActivities ? (
        <div className={styles.moreActions}>
          <button
            type="button"
            className={styles.secondaryAction}
            onClick={() => setVisibleCount((current) => current + LOAD_MORE_STEP)}
          >
            Mostrar más ({visibleActivities.length - visibleCount} restantes)
          </button>
        </div>
      ) : null}
    </section>
  );
}
