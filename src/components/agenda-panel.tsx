"use client";

import { useEffect, useMemo, useState } from "react";

import styles from "./agenda-panel.module.css";

const AGENDA_STORAGE_KEY = "trainvic-agenda-v1";

type MealKey =
  | "desayuno"
  | "mediaManana"
  | "comida"
  | "merienda"
  | "cena"
  | "hidratacion";

type AgendaDayEntry = {
  meals: Record<MealKey, string>;
  notes: string;
};

type AgendaStore = Record<string, AgendaDayEntry>;

type MealField = {
  key: MealKey;
  label: string;
  icon: string;
  placeholder: string;
};

const mealFields: MealField[] = [
  {
    key: "desayuno",
    label: "Desayuno",
    icon: "☀",
    placeholder: "Ej: Avena + yogur + fruta + cafe",
  },
  {
    key: "mediaManana",
    label: "Media mañana",
    icon: "◔",
    placeholder: "Ej: Fruta, frutos secos o sandwich",
  },
  {
    key: "comida",
    label: "Comida",
    icon: "◉",
    placeholder: "Ej: Arroz + pollo + ensalada + aceite de oliva",
  },
  {
    key: "merienda",
    label: "Merienda",
    icon: "◑",
    placeholder: "Ej: Tostada + pavo / yogur + cereal",
  },
  {
    key: "cena",
    label: "Cena",
    icon: "☾",
    placeholder: "Ej: Pescado + verduras + patata cocida",
  },
  {
    key: "hidratacion",
    label: "Hidratación y extras",
    icon: "💧",
    placeholder: "Litros de agua, cafe, isotónica, suplementos",
  },
];

function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseDateKey(dateKey: string): Date {
  return new Date(`${dateKey}T00:00:00`);
}

function getPreviousDateKey(dateKey: string): string {
  const date = parseDateKey(dateKey);
  date.setDate(date.getDate() - 1);
  return toDateKey(date);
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

function buildEmptyDayEntry(): AgendaDayEntry {
  return {
    meals: {
      desayuno: "",
      mediaManana: "",
      comida: "",
      merienda: "",
      cena: "",
      hidratacion: "",
    },
    notes: "",
  };
}

function sanitizeDayEntry(value: unknown): AgendaDayEntry {
  const fallback = buildEmptyDayEntry();
  if (!value || typeof value !== "object") {
    return fallback;
  }
  const raw = value as Partial<AgendaDayEntry> & {
    meals?: Partial<Record<MealKey, string>>;
  };

  return {
    meals: {
      desayuno: raw.meals?.desayuno ?? "",
      mediaManana: raw.meals?.mediaManana ?? "",
      comida: raw.meals?.comida ?? "",
      merienda: raw.meals?.merienda ?? "",
      cena: raw.meals?.cena ?? "",
      hidratacion: raw.meals?.hidratacion ?? "",
    },
    notes: raw.notes ?? "",
  };
}

export function AgendaPanel() {
  const [selectedDate, setSelectedDate] = useState(() => toDateKey(new Date()));
  const [monthAnchor, setMonthAnchor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [agendaByDate, setAgendaByDate] = useState<AgendaStore>(() => {
    if (typeof window === "undefined") {
      return {};
    }
    try {
      const raw = window.localStorage.getItem(AGENDA_STORAGE_KEY);
      if (!raw) {
        return {};
      }
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      const safeStore: AgendaStore = {};
      for (const [dateKey, value] of Object.entries(parsed)) {
        if (/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
          safeStore[dateKey] = sanitizeDayEntry(value);
        }
      }
      return safeStore;
    } catch {
      return {};
    }
  });
  const [message, setMessage] = useState(
    "Registra tu comida diaria para llevar control nutricional.",
  );
  const [draftEntry, setDraftEntry] = useState<AgendaDayEntry>(buildEmptyDayEntry());

  useEffect(() => {
    try {
      window.localStorage.setItem(AGENDA_STORAGE_KEY, JSON.stringify(agendaByDate));
    } catch {
      // Si localStorage está lleno/bloqueado, evitamos romper la edición.
    }
  }, [agendaByDate]);

  const currentEntry = useMemo(
    () => agendaByDate[selectedDate] ?? buildEmptyDayEntry(),
    [agendaByDate, selectedDate],
  );
  const monthGrid = useMemo(() => buildMonthGrid(monthAnchor), [monthAnchor]);
  const monthLabel = useMemo(() => formatMonthTitle(monthAnchor), [monthAnchor]);
  const recentHistory = useMemo(
    () =>
      Object.entries(agendaByDate)
        .filter(([, entry]) =>
          mealFields.some((field) => entry.meals[field.key].trim().length > 0) ||
          entry.notes.trim().length > 0
        )
        .sort(([left], [right]) => right.localeCompare(left))
        .slice(0, 10),
    [agendaByDate],
  );

  useEffect(() => {
    setDraftEntry(sanitizeDayEntry(agendaByDate[selectedDate]));
  }, [agendaByDate, selectedDate]);

  const completedMeals = useMemo(
    () =>
      mealFields.reduce((total, field) => {
        return currentEntry.meals[field.key].trim().length > 0 ? total + 1 : total;
      }, 0),
    [currentEntry.meals],
  );

  const dayLabel = useMemo(
    () =>
      new Intl.DateTimeFormat("es-ES", {
        weekday: "long",
        day: "2-digit",
        month: "long",
      }).format(parseDateKey(selectedDate)),
    [selectedDate],
  );

  function updateDraftMeal(mealKey: MealKey, value: string) {
    setDraftEntry((current) => ({
      ...current,
      meals: {
        ...current.meals,
        [mealKey]: value,
      },
    }));
  }

  function saveMeal(mealKey: MealKey) {
    const value = draftEntry.meals[mealKey];
    setAgendaByDate((current) => {
      const entry = sanitizeDayEntry(current[selectedDate]);
      return {
        ...current,
        [selectedDate]: {
          ...entry,
          meals: {
            ...entry.meals,
            [mealKey]: value,
          },
        },
      };
    });
    const label = mealFields.find((field) => field.key === mealKey)?.label ?? "Comida";
    setMessage(`${label} guardado para ${selectedDate}.`);
  }

  function updateDraftNotes(value: string) {
    setDraftEntry((current) => ({
      ...current,
      notes: value,
    }));
  }

  function saveNotes() {
    const notes = draftEntry.notes;
    setAgendaByDate((current) => {
      const entry = sanitizeDayEntry(current[selectedDate]);
      return {
        ...current,
        [selectedDate]: {
          ...entry,
          notes,
        },
      };
    });
    setMessage(`Notas guardadas para ${selectedDate}.`);
  }

  function saveAll() {
    setAgendaByDate((current) => ({
      ...current,
      [selectedDate]: sanitizeDayEntry(draftEntry),
    }));
    setMessage(`Agenda del día guardada (${selectedDate}).`);
  }

  function clearCurrentDay() {
    const empty = buildEmptyDayEntry();
    setAgendaByDate((current) => ({ ...current, [selectedDate]: empty }));
    setDraftEntry(empty);
    setMessage("Día limpiado. Ya puedes registrar de nuevo tus comidas.");
  }

  function copyPreviousDay() {
    const previousDate = getPreviousDateKey(selectedDate);
    const previousEntry = agendaByDate[previousDate];
    if (!previousEntry) {
      setMessage("No hay registro del día anterior para copiar.");
      return;
    }

    const normalized = sanitizeDayEntry(previousEntry);
    setAgendaByDate((current) => ({ ...current, [selectedDate]: normalized }));
    setDraftEntry(normalized);
    setMessage("Comidas copiadas desde el día anterior.");
  }

  return (
    <section className={styles.panel}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>Agenda/Diario</p>
          <h2>Control diario de alimentación</h2>
          <p className={styles.copy}>
            Registra aquí tus comidas del día para tener una visión clara de tu nutrición.
          </p>
        </div>
        <div className={styles.headerTools}>
          <label className={styles.dateField}>
            <span>Fecha</span>
            <input
              type="date"
              value={selectedDate}
              onChange={(event) => {
                setSelectedDate(event.target.value);
                setMessage("Fecha cambiada. Puedes editar las comidas de este día.");
              }}
            />
          </label>
          <button type="button" className={styles.secondaryButton} onClick={saveAll}>
            Guardar día
          </button>
          <button type="button" className={styles.secondaryButton} onClick={copyPreviousDay}>
            Copiar día anterior
          </button>
          <button type="button" className={styles.dangerButton} onClick={clearCurrentDay}>
            Limpiar día
          </button>
        </div>
      </header>

      <section className={styles.statusRow}>
        <article className={styles.kpiCard}>
          <span>Fecha activa</span>
          <strong>{dayLabel}</strong>
        </article>
        <article className={styles.kpiCard}>
          <span>Bloques completados</span>
          <strong>
            {completedMeals}/{mealFields.length}
          </strong>
        </article>
        <article className={styles.kpiCard}>
          <span>Estado</span>
          <strong>{completedMeals >= 4 ? "Buen control" : "En progreso"}</strong>
        </article>
      </section>

      <p className={styles.message}>{message}</p>

      <section className={styles.calendarAndHistory}>
        <article className={styles.calendarCard}>
          <div className={styles.calendarHead}>
            <h3>Calendario de comidas</h3>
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
            <span>L</span>
            <span>M</span>
            <span>X</span>
            <span>J</span>
            <span>V</span>
            <span>S</span>
            <span>D</span>
          </div>
          <div className={styles.calendarGrid}>
            {monthGrid.map((date) => {
              const key = toDateKey(date);
              const outMonth = date.getMonth() !== monthAnchor.getMonth();
              const selected = key === selectedDate;
              const entry = agendaByDate[key];
              const hasData = Boolean(
                entry &&
                  (mealFields.some((field) => entry.meals[field.key].trim().length > 0) ||
                    entry.notes.trim().length > 0),
              );
              return (
                <button
                  key={key}
                  type="button"
                  className={
                    selected
                      ? styles.daySelected
                      : hasData
                        ? styles.dayWithData
                        : styles.dayCell
                  }
                  data-out={outMonth ? "1" : "0"}
                  onClick={() => {
                    setSelectedDate(key);
                  }}
                >
                  <span>{date.getDate()}</span>
                </button>
              );
            })}
          </div>
        </article>

        <article className={styles.historyCard}>
          <h3>Historial del día seleccionado</h3>
          <p className={styles.historyDate}>{selectedDate}</p>
          <div className={styles.historyList}>
            {mealFields.map((field) => (
              <div key={`history-${field.key}`} className={styles.historyItem}>
                <strong>
                  {field.icon} {field.label}
                </strong>
                <p>{currentEntry.meals[field.key].trim() || "Sin registrar"}</p>
              </div>
            ))}
            <div className={styles.historyItem}>
              <strong>📝 Notas</strong>
              <p>{currentEntry.notes.trim() || "Sin notas"}</p>
            </div>
          </div>
        </article>
      </section>

      <section className={styles.mealsGrid}>
        {mealFields.map((field) => (
          <article key={field.key} className={styles.mealCard}>
            <label className={styles.mealLabel} htmlFor={`agenda-${field.key}`}>
              <span className={styles.mealIcon}>{field.icon}</span>
              <span>{field.label}</span>
            </label>
            <textarea
              id={`agenda-${field.key}`}
              value={draftEntry.meals[field.key]}
              onChange={(event) => updateDraftMeal(field.key, event.target.value)}
              placeholder={field.placeholder}
              rows={3}
            />
            <button
              type="button"
              className={styles.saveMealButton}
              onClick={() => saveMeal(field.key)}
            >
              Guardar {field.label.toLowerCase()}
            </button>
          </article>
        ))}
      </section>

      <article className={styles.notesCard}>
        <label htmlFor="agenda-notes">Notas del día</label>
        <textarea
          id="agenda-notes"
          value={draftEntry.notes}
          onChange={(event) => updateDraftNotes(event.target.value)}
          placeholder="Sensaciones, hambre, digestión, energía en el entreno, etc."
          rows={4}
        />
        <button type="button" className={styles.saveMealButton} onClick={saveNotes}>
          Guardar notas
        </button>
      </article>

      <article className={styles.agendaSheet}>
        <div className={styles.sheetHead}>
          <h3>Hoja de agenda · {selectedDate}</h3>
          <small>Vista rápida de lo guardado</small>
        </div>
        <div className={styles.sheetLines}>
          {mealFields.map((field) => (
            <div key={`sheet-${field.key}`} className={styles.sheetLine}>
              <span className={styles.sheetLabel}>
                {field.icon} {field.label}
              </span>
              <p>{currentEntry.meals[field.key].trim() || "—"}</p>
            </div>
          ))}
          <div className={styles.sheetLine}>
            <span className={styles.sheetLabel}>📝 Notas</span>
            <p>{currentEntry.notes.trim() || "—"}</p>
          </div>
        </div>
      </article>

      {recentHistory.length > 0 ? (
        <article className={styles.recentCard}>
          <h3>Últimos registros</h3>
          <div className={styles.recentList}>
            {recentHistory.map(([dateKey, entry]) => (
              <button
                key={dateKey}
                type="button"
                className={styles.recentItem}
                onClick={() => {
                  setSelectedDate(dateKey);
                  const date = parseDateKey(dateKey);
                  setMonthAnchor(new Date(date.getFullYear(), date.getMonth(), 1));
                }}
              >
                <strong>{dateKey}</strong>
                <small>
                  {mealFields.reduce(
                    (total, field) => total + (entry.meals[field.key].trim() ? 1 : 0),
                    0,
                  )}{" "}
                  comidas · {entry.notes.trim() ? "con notas" : "sin notas"}
                </small>
              </button>
            ))}
          </div>
        </article>
      ) : null}
    </section>
  );
}
