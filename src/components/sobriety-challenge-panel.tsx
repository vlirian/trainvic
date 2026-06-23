"use client";

import { useEffect, useMemo, useState } from "react";

import styles from "./sobriety-challenge-panel.module.css";
import { syncSobrietyToHabitsApi, SOBRIETY_UPDATED_EVENT } from "@/lib/sobriety-habit-sync";

const STORAGE_KEY = "retoSinAlcoholData";
const LEGACY_APP_URL = "/legacy/mireto/";
const BADGE_DAYS = [1, 3, 7, 14, 30, 90, 180, 365, 730, 1825];
const HEALTH_MILESTONES: { days: number; title: string; detail: string }[] = [
  { days: 1, title: "Primer día", detail: "El cuerpo empieza a eliminar el alcohol y mejora la hidratación." },
  { days: 3, title: "72 horas", detail: "Suele mejorar el sueño y baja el pico de ansiedad inicial." },
  { days: 7, title: "1 semana", detail: "Energía más estable y mejor aspecto de la piel." },
  { days: 14, title: "2 semanas", detail: "Mejor digestión y menos calorías líquidas: ayuda a tu déficit." },
  { days: 30, title: "1 mes", detail: "La grasa del hígado se reduce y mejora la concentración." },
  { days: 90, title: "3 meses", detail: "Sueño profundo más estable y mejor salud cardiovascular." },
  { days: 180, title: "6 meses", detail: "Energía y estado de ánimo notablemente mejores." },
  { days: 365, title: "1 año", detail: "Reducción significativa de riesgos a largo plazo." },
];
const MONTH_NAMES = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];
const WEEKDAY_LABELS = ["L", "M", "X", "J", "V", "S", "D"];

type SobrietyLog = {
  date: string;
  drank?: "yes" | "no";
  mood?: number | null;
  craving?: number | null;
  trigger?: string | null;
  helped?: string | null;
  note?: string | null;
};

type SobrietySettings = {
  dailySpendEstimate?: number;
  challengeName?: string;
  challengeStartDate?: string;
  currencyCode?: string;
  showMoney?: boolean;
  targetDays?: number;
  weekStartsMonday?: boolean;
};

type SobrietyData = {
  settings: SobrietySettings;
  logs: SobrietyLog[];
};

type SummaryState = {
  challengeName: string;
  streak: number;
  bestStreak: number;
  targetDays: number;
  dryDays: number;
  moneySaved: number;
  currencyCode: string;
  moodAvg: number | null;
  cravingAvg: number | null;
  latestDate: string | null;
  nextBadgeDays: number | null;
  riskLabel: string;
  weeklyConsistency: number;
  recentNotes: Array<{ date: string; text: string }>;
};

type NativeTab = "checkin" | "calendar" | "settings";

type CheckinDraft = {
  drank: "" | "yes" | "no";
  mood: number;
  craving: number;
  trigger: string;
  helped: string;
  note: string;
};

type SettingsDraft = {
  challengeName: string;
  challengeStartDate: string;
  dailySpendEstimate: string;
  currencyCode: string;
  targetDays: string;
  showMoney: boolean;
};

type CalendarCell = {
  date: string;
  day: number;
  inMonth: boolean;
  isToday: boolean;
  drank: "yes" | "no" | null;
};

const EMPTY_SUMMARY: SummaryState = {
  challengeName: "Reto sin alcohol",
  streak: 0,
  bestStreak: 0,
  targetDays: 90,
  dryDays: 0,
  moneySaved: 0,
  currencyCode: "EUR",
  moodAvg: null,
  cravingAvg: null,
  latestDate: null,
  nextBadgeDays: 1,
  riskLabel: "Sin datos",
  weeklyConsistency: 0,
  recentNotes: [],
};

const DEFAULT_SOBRIETY_SETTINGS: SobrietySettings = {
  dailySpendEstimate: 6,
  challengeName: "Reto sin alcohol",
  challengeStartDate: "",
  currencyCode: "EUR",
  showMoney: true,
  targetDays: 90,
  weekStartsMonday: true,
};

function getTodayKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function toInputDate(value: Date): string {
  return getTodayKey(value);
}

function formatDisplayDate(date: string): string {
  try {
    const parsed = new Date(`${date}T12:00:00`);
    return parsed.toLocaleDateString("es-ES", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return date;
  }
}

function shiftMonth(date: Date, delta: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + delta, 1);
}

function average(values: number[]): number | null {
  if (values.length === 0) {
    return null;
  }
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function normalizeLog(log: Partial<SobrietyLog>): SobrietyLog {
  return {
    date: typeof log.date === "string" ? log.date : getTodayKey(),
    drank: log.drank === "yes" || log.drank === "no" ? log.drank : undefined,
    mood: Number.isFinite(Number(log.mood)) ? Number(log.mood) : 3,
    craving: Number.isFinite(Number(log.craving)) ? Number(log.craving) : 3,
    trigger: typeof log.trigger === "string" ? log.trigger : "",
    helped: typeof log.helped === "string" ? log.helped : "",
    note: typeof log.note === "string" ? log.note : "",
  };
}

function readSobrietyData(): SobrietyData {
  if (typeof window === "undefined") {
    return { settings: DEFAULT_SOBRIETY_SETTINGS, logs: [] };
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { settings: DEFAULT_SOBRIETY_SETTINGS, logs: [] };
    }
    const parsed = JSON.parse(raw) as Partial<SobrietyData>;
    return {
      settings: {
        ...DEFAULT_SOBRIETY_SETTINGS,
        ...(parsed.settings ?? {}),
      },
      logs: Array.isArray(parsed.logs) ? parsed.logs.map(normalizeLog) : [],
    };
  } catch {
    return { settings: DEFAULT_SOBRIETY_SETTINGS, logs: [] };
  }
}

function writeSobrietyData(data: SobrietyData) {
  if (typeof window === "undefined") {
    return;
  }

  const nextData: SobrietyData = {
    settings: {
      ...DEFAULT_SOBRIETY_SETTINGS,
      ...(data.settings ?? {}),
    },
    logs: [...(data.logs ?? [])]
      .map(normalizeLog)
      .sort((left, right) => (left.date < right.date ? 1 : -1)),
  };

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextData));
  window.dispatchEvent(new CustomEvent(SOBRIETY_UPDATED_EVENT));
}

function getCurrencySymbol(code: string): string {
  const upper = code.toUpperCase();
  if (upper === "EUR") return "EUR";
  if (upper === "USD") return "USD";
  if (upper === "GBP") return "GBP";
  return upper;
}

// Mejor racha historica: tramo mas largo de dias naturales consecutivos
// marcados como "sin beber".
function computeBestStreak(logs: SobrietyLog[]): number {
  const dryDates = [...new Set(logs.filter((log) => log.drank === "no").map((log) => log.date))]
    .sort();
  let best = 0;
  let run = 0;
  let prev: number | null = null;
  for (const date of dryDates) {
    const time = new Date(`${date}T00:00:00`).getTime();
    run = prev !== null && time - prev === 86400000 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = time;
  }
  return best;
}

type PatternStat = { label: string; count: number; drinkCount: number };

// Agrupa por el texto de un campo libre (trigger / helped) para ver patrones.
function analyzeField(logs: SobrietyLog[], field: "trigger" | "helped"): PatternStat[] {
  const map = new Map<string, PatternStat>();
  for (const log of logs) {
    const raw = String(log[field] ?? "").trim();
    if (!raw) {
      continue;
    }
    const key = raw.toLowerCase();
    const existing = map.get(key) ?? { label: raw, count: 0, drinkCount: 0 };
    existing.count += 1;
    if (log.drank === "yes") {
      existing.drinkCount += 1;
    }
    map.set(key, existing);
  }
  return [...map.values()].sort((left, right) => right.count - left.count).slice(0, 5);
}

function computeStreak(logs: SobrietyLog[]): number {
  const sorted = [...logs]
    .filter((log) => typeof log.date === "string")
    .sort((left, right) => (left.date < right.date ? 1 : -1));
  let streak = 0;

  for (const log of sorted) {
    if (log.drank !== "no") {
      break;
    }
    streak += 1;
  }

  return streak;
}

function readSummary(data?: SobrietyData): SummaryState {
  const source = data ?? readSobrietyData();

  try {
    const logs = Array.isArray(source.logs) ? source.logs : [];
    const settings = source.settings ?? DEFAULT_SOBRIETY_SETTINGS;
    const sortedLogs = [...logs]
      .filter((log) => typeof log?.date === "string")
      .sort((left, right) => (left.date < right.date ? 1 : -1));
    const dryDays = sortedLogs.filter((log) => log.drank === "no").length;
    const streak = computeStreak(sortedLogs);
    const bestStreak = Math.max(computeBestStreak(sortedLogs), streak);
    const targetDays = Math.max(7, Number(settings.targetDays ?? 90) || 90);
    const dailySpendEstimate = Number(settings.dailySpendEstimate ?? 0);
    const moneySaved = dryDays * (Number.isFinite(dailySpendEstimate) ? dailySpendEstimate : 0);
    const last7 = sortedLogs.slice(0, 7);
    const moodAvg = average(
      last7.map((log) => Number(log.mood)).filter((value) => Number.isFinite(value)),
    );
    const cravingAvg = average(
      last7.map((log) => Number(log.craving)).filter((value) => Number.isFinite(value)),
    );
    const nextBadgeDays = BADGE_DAYS.find((days) => streak < days) ?? null;
    const weeklyConsistency =
      last7.length > 0
        ? Math.round((last7.filter((log) => log.drank === "no").length / last7.length) * 100)
        : 0;
    const recentNotes = sortedLogs
      .filter((log) => typeof log.note === "string" && log.note.trim().length > 0)
      .slice(0, 4)
      .map((log) => ({
        date: log.date,
        text: String(log.note).trim(),
      }));

    let riskLabel = "Bajo";
    if (cravingAvg !== null && cravingAvg >= 4) {
      riskLabel = "Alto";
    } else if (cravingAvg !== null && cravingAvg >= 2.5) {
      riskLabel = "Medio";
    } else if (last7.some((log) => log.drank === "yes")) {
      riskLabel = "Atencion";
    }

    return {
      challengeName: settings.challengeName?.trim() || "Reto sin alcohol",
      streak,
      bestStreak,
      targetDays,
      dryDays,
      moneySaved,
      currencyCode: settings.currencyCode?.trim() || "EUR",
      moodAvg,
      cravingAvg,
      latestDate: sortedLogs[0]?.date ?? null,
      nextBadgeDays,
      riskLabel,
      weeklyConsistency,
      recentNotes,
    };
  } catch {
    return EMPTY_SUMMARY;
  }
}

function formatMetric(value: number | null, digits = 1): string {
  return value === null ? "Sin dato" : value.toFixed(digits);
}

// Variante con dominio fijo 1-5, para que mood y craving compartan eje.
function buildFixedSparklinePath(values: number[], width: number, height: number): string {
  if (values.length < 2) {
    return "";
  }
  const min = 1;
  const max = 5;
  const range = max - min;

  return values
    .map((value, index) => {
      const clamped = Math.min(max, Math.max(min, value));
      const x = (index / Math.max(1, values.length - 1)) * (width - 8) + 4;
      const y = (1 - (clamped - min) / range) * (height - 8) + 4;
      return `${index === 0 ? "M" : "L"} ${x.toFixed(2)} ${y.toFixed(2)}`;
    })
    .join(" ");
}

function readSeries(field: "craving" | "mood", data?: SobrietyData): number[] {
  const source = data ?? readSobrietyData();

  return [...source.logs]
    .sort((left, right) => (left.date > right.date ? 1 : -1))
    .slice(-12)
    .map((log) => Number(log[field]))
    .filter((value) => Number.isFinite(value));
}

function readCravingSeries(data?: SobrietyData): number[] {
  return readSeries("craving", data);
}

function readMoodSeries(data?: SobrietyData): number[] {
  return readSeries("mood", data);
}

function buildDraft(log?: SobrietyLog | null): CheckinDraft {
  return {
    drank: log?.drank ?? "",
    mood: Number(log?.mood ?? 3),
    craving: Number(log?.craving ?? 3),
    trigger: log?.trigger ?? "",
    helped: log?.helped ?? "",
    note: log?.note ?? "",
  };
}

function buildSettingsDraft(settings: SobrietySettings): SettingsDraft {
  return {
    challengeName: settings.challengeName?.trim() || "Reto sin alcohol",
    challengeStartDate: settings.challengeStartDate || "",
    dailySpendEstimate: String(settings.dailySpendEstimate ?? 6),
    currencyCode: settings.currencyCode || "EUR",
    targetDays: String(settings.targetDays ?? 90),
    showMoney: settings.showMoney !== false,
  };
}

function buildCalendarCells(cursor: Date, logs: SobrietyLog[]): CalendarCell[] {
  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const firstDay = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const startOffset = (firstDay.getDay() + 6) % 7;
  const byDate = new Map(logs.map((entry) => [entry.date, entry]));
  const todayKey = getTodayKey();
  const cells: CalendarCell[] = [];

  for (let index = startOffset; index > 0; index -= 1) {
    const date = new Date(year, month, 1 - index);
    const dateKey = toInputDate(date);
    cells.push({
      date: dateKey,
      day: date.getDate(),
      inMonth: false,
      isToday: dateKey === todayKey,
      drank: byDate.get(dateKey)?.drank ?? null,
    });
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const dateKey = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    cells.push({
      date: dateKey,
      day,
      inMonth: true,
      isToday: dateKey === todayKey,
      drank: byDate.get(dateKey)?.drank ?? null,
    });
  }

  while (cells.length % 7 !== 0) {
    const nextDate = new Date(year, month, daysInMonth + (cells.length % 7) + 1);
    const dateKey = toInputDate(nextDate);
    cells.push({
      date: dateKey,
      day: nextDate.getDate(),
      inMonth: false,
      isToday: dateKey === todayKey,
      drank: byDate.get(dateKey)?.drank ?? null,
    });
  }

  return cells;
}

function getLogForDate(data: SobrietyData, date: string): SobrietyLog | null {
  return data.logs.find((entry) => entry.date === date) ?? null;
}

function upsertLog(data: SobrietyData, date: string, draft: CheckinDraft): SobrietyData {
  const logs = [...data.logs];
  const nextLog = normalizeLog({
    date,
    drank: draft.drank || undefined,
    mood: draft.mood,
    craving: draft.craving,
    trigger: draft.trigger,
    helped: draft.helped,
    note: draft.note,
  });
  const index = logs.findIndex((entry) => entry.date === date);

  if (!nextLog.drank) {
    if (index >= 0) {
      logs.splice(index, 1);
    }
  } else if (index >= 0) {
    logs[index] = nextLog;
  } else {
    logs.push(nextLog);
  }

  return {
    ...data,
    logs,
  };
}

export function SobrietyChallengePanel() {
  const [data, setData] = useState<SobrietyData>({
    settings: DEFAULT_SOBRIETY_SETTINGS,
    logs: [],
  });
  const [summary, setSummary] = useState<SummaryState>(EMPTY_SUMMARY);
  const [cravingSeries, setCravingSeries] = useState<number[]>([]);
  const [moodSeries, setMoodSeries] = useState<number[]>([]);
  const [message, setMessage] = useState(
    "Resumen integrado de tu app para dejar el alcohol, con acceso directo a la experiencia completa.",
  );
  const [iframeKey, setIframeKey] = useState(0);
  const [nativeTab, setNativeTab] = useState<NativeTab>("checkin");
  const [selectedDate, setSelectedDate] = useState(getTodayKey());
  const [calendarCursor, setCalendarCursor] = useState(() => new Date());
  const [showLegacy, setShowLegacy] = useState(false);
  const [checkinDraft, setCheckinDraft] = useState<CheckinDraft>(buildDraft());
  const [settingsDraft, setSettingsDraft] = useState<SettingsDraft>(
    buildSettingsDraft(DEFAULT_SOBRIETY_SETTINGS),
  );

  useEffect(() => {
    const refresh = () => {
      const latestData = readSobrietyData();
      setData(latestData);
      setSummary(readSummary(latestData));
      setCravingSeries(readCravingSeries(latestData));
      setMoodSeries(readMoodSeries(latestData));
      setSettingsDraft(buildSettingsDraft(latestData.settings));
      setCheckinDraft(buildDraft(getLogForDate(latestData, selectedDate)));
      void syncSobrietyToHabitsApi();
    };
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) {
        return;
      }
      if (event.data?.type === "trainvic-sobriety-updated") {
        refresh();
      }
    };

    refresh();
    const intervalId = window.setInterval(refresh, 12000);
    window.addEventListener("focus", refresh);
    window.addEventListener("storage", refresh);
    window.addEventListener(SOBRIETY_UPDATED_EVENT, refresh);
    window.addEventListener("message", handleMessage);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("storage", refresh);
      window.removeEventListener(SOBRIETY_UPDATED_EVENT, refresh);
      window.removeEventListener("message", handleMessage);
    };
  }, [selectedDate]);

  const progressToNextBadge = useMemo(() => {
    if (summary.nextBadgeDays === null) {
      return 100;
    }
    return Math.min(100, Math.round((summary.streak / summary.nextBadgeDays) * 100));
  }, [summary.nextBadgeDays, summary.streak]);

  const targetProgress = useMemo(() => {
    if (summary.targetDays <= 0) {
      return 0;
    }
    return Math.min(100, Math.round((summary.streak / summary.targetDays) * 100));
  }, [summary.streak, summary.targetDays]);

  const cravingPath = buildFixedSparklinePath(cravingSeries, 220, 70);
  const moodPath = buildFixedSparklinePath(moodSeries, 220, 70);
  const hasTrend = cravingSeries.length >= 2 || moodSeries.length >= 2;
  const selectedLog = useMemo(() => getLogForDate(data, selectedDate), [data, selectedDate]);
  const calendarCells = useMemo(
    () => buildCalendarCells(calendarCursor, data.logs),
    [calendarCursor, data.logs],
  );
  const monthDryDays = useMemo(() => {
    const monthKey = `${calendarCursor.getFullYear()}-${String(calendarCursor.getMonth() + 1).padStart(2, "0")}-`;
    return data.logs.filter((log) => log.date.startsWith(monthKey) && log.drank === "no").length;
  }, [calendarCursor, data.logs]);
  const recentLogs = useMemo(
    () => [...data.logs].sort((left, right) => (left.date < right.date ? 1 : -1)).slice(0, 6),
    [data.logs],
  );
  const triggerStats = useMemo(() => analyzeField(data.logs, "trigger"), [data.logs]);
  const helperStats = useMemo(() => analyzeField(data.logs, "helped"), [data.logs]);
  const maxTriggerCount = Math.max(...triggerStats.map((item) => item.count), 1);
  const maxHelperCount = Math.max(...helperStats.map((item) => item.count), 1);

  async function persist(nextData: SobrietyData, nextMessage: string) {
    writeSobrietyData(nextData);
    setData(nextData);
    setSummary(readSummary(nextData));
    setCravingSeries(readCravingSeries(nextData));
    setMoodSeries(readMoodSeries(nextData));
    setCheckinDraft(buildDraft(getLogForDate(nextData, selectedDate)));
    setSettingsDraft(buildSettingsDraft(nextData.settings));
    setMessage(nextMessage);
    await syncSobrietyToHabitsApi();
  }

  async function handleQuickMark(drank: "yes" | "no") {
    const nextData = upsertLog(data, selectedDate, {
      ...checkinDraft,
      drank,
    });
    await persist(
      nextData,
      drank === "no"
        ? `${formatDisplayDate(selectedDate)} marcado como sin beber.`
        : `${formatDisplayDate(selectedDate)} marcado como con consumo.`,
    );
  }

  async function handleClearSelectedDay() {
    const nextData = upsertLog(data, selectedDate, {
      ...checkinDraft,
      drank: "",
    });
    await persist(nextData, `${formatDisplayDate(selectedDate)} limpiado del registro.`);
  }

  async function handleSaveCheckin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextData = upsertLog(data, selectedDate, checkinDraft);
    await persist(nextData, `Check-in guardado para ${formatDisplayDate(selectedDate)}.`);
  }

  async function handleSaveSettings(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextData: SobrietyData = {
      ...data,
      settings: {
        ...data.settings,
        challengeName: settingsDraft.challengeName.trim() || "Reto sin alcohol",
        challengeStartDate: settingsDraft.challengeStartDate,
        dailySpendEstimate: Number(settingsDraft.dailySpendEstimate) || 0,
        currencyCode: settingsDraft.currencyCode.trim().toUpperCase() || "EUR",
        targetDays: Math.max(7, Number(settingsDraft.targetDays) || 90),
        showMoney: settingsDraft.showMoney,
      },
    };
    await persist(nextData, "Ajustes del reto guardados.");
  }

  return (
    <section className={styles.panel}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>Reto integrado</p>
          <h2>{summary.challengeName}</h2>
          <p className={styles.copy}>
            El reto ya tiene centro nativo en React: check-in, calendario y ajustes rápidos, con
            la experiencia clásica solo como respaldo.
          </p>
        </div>

        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.primaryButton}
            onClick={() => {
              const latestData = readSobrietyData();
              setData(latestData);
              setSummary(readSummary(latestData));
              setCravingSeries(readCravingSeries(latestData));
      setMoodSeries(readMoodSeries(latestData));
              setMessage(`Resumen actualizado a ${new Date().toLocaleTimeString("es-ES")}.`);
            }}
          >
            Refrescar resumen
          </button>
          <a className={styles.secondaryButton} href={LEGACY_APP_URL} target="_blank" rel="noreferrer">
            Abrir app clásica
          </a>
          <button
            type="button"
            className={styles.ghostButton}
            onClick={() => setShowLegacy((current) => !current)}
          >
            {showLegacy ? "Ocultar clásica" : "Mostrar clásica"}
          </button>
        </div>
      </header>

      <section className={styles.kpiGrid}>
        <article className={styles.kpiCard}>
          <span>Racha actual</span>
          <strong>{summary.streak} dias</strong>
          <p>
            {summary.nextBadgeDays
              ? `Proximo hito en ${summary.nextBadgeDays - summary.streak} dias`
              : "Todos los hitos desbloqueados"}
          </p>
        </article>
        <article className={styles.kpiCard}>
          <span>Dias sin beber</span>
          <strong>{summary.dryDays}</strong>
          <p>
            {summary.latestDate
              ? `Ultimo check-in: ${summary.latestDate}`
              : "Sin check-ins todavia"}
          </p>
        </article>
        <article className={styles.kpiCard}>
          <span>Ahorro estimado</span>
          <strong>
            {summary.moneySaved.toFixed(0)} {getCurrencySymbol(summary.currencyCode)}
          </strong>
          <p>Calculado con tu gasto diario medio configurado.</p>
        </article>
        <article className={styles.kpiCard}>
          <span>Mejor racha</span>
          <strong>{summary.bestStreak} dias</strong>
          <p>
            {summary.bestStreak > summary.streak
              ? "Tu record a batir"
              : summary.bestStreak > 0
                ? "Estas en tu mejor racha"
                : "Aun sin racha registrada"}
          </p>
        </article>
        <article className={styles.kpiCard}>
          <span>Riesgo actual</span>
          <strong>{summary.riskLabel}</strong>
          <p>Basado en craving reciente y consistencia semanal.</p>
        </article>
      </section>

      <section className={styles.insightGrid}>
        <article className={styles.progressCard}>
          <div className={styles.cardHeader}>
            <div>
              <p className={styles.cardEyebrow}>Progreso</p>
              <h3>Siguiente hito de racha</h3>
            </div>
            <span className={styles.badgeChip}>{progressToNextBadge}%</span>
          </div>
          <div className={styles.track}>
            <div className={styles.fill} style={{ width: `${Math.max(4, progressToNextBadge)}%` }} />
          </div>
          <p className={styles.helperText}>
            {summary.nextBadgeDays === null
              ? "Ya superaste todos los hitos definidos en la app original."
              : `Vas ${summary.streak}/${summary.nextBadgeDays} dias hacia la siguiente insignia.`}
          </p>

          <div className={styles.targetBlock}>
            <div className={styles.targetHead}>
              <span>Objetivo del reto</span>
              <span className={styles.badgeChip}>
                {summary.streak}/{summary.targetDays} dias · {targetProgress}%
              </span>
            </div>
            <div className={styles.track}>
              <div className={styles.fill} style={{ width: `${Math.max(4, targetProgress)}%` }} />
            </div>
          </div>
        </article>

        <article className={styles.sparkCard}>
          <div className={styles.cardHeader}>
            <div>
              <p className={styles.cardEyebrow}>Estado semanal</p>
              <h3>Ánimo y craving</h3>
            </div>
            <span className={styles.badgeChip}>{summary.weeklyConsistency}% limpio</span>
          </div>
          <div className={styles.sparkWrap}>
            {hasTrend ? (
              <svg
                viewBox="0 0 220 70"
                className={styles.sparkSvg}
                aria-label="Tendencia de animo y craving (escala 1 a 5)"
              >
                {moodPath ? <path d={moodPath} className={styles.moodLine} /> : null}
                {cravingPath ? <path d={cravingPath} className={styles.sparkLine} /> : null}
              </svg>
            ) : (
              <div className={styles.sparkEmpty}>Aun no hay suficiente historico todavia.</div>
            )}
          </div>
          <div className={styles.legendRow}>
            <span className={styles.legendMood}>● Ánimo (sube = mejor)</span>
            <span className={styles.legendCraving}>● Craving (baja = mejor)</span>
          </div>
          <div className={styles.metricRow}>
            <p>
              Mood medio: <strong>{formatMetric(summary.moodAvg)}</strong>
            </p>
            <p>
              Craving medio: <strong>{formatMetric(summary.cravingAvg)}</strong>
            </p>
          </div>
        </article>
      </section>

      <section className={styles.nativeCard}>
        <div className={styles.cardHeader}>
          <div>
            <p className={styles.cardEyebrow}>Modo nativo</p>
            <h3>Centro del reto en React</h3>
          </div>
          <span className={styles.message}>{message}</span>
        </div>

        <div className={styles.nativeTabs}>
          <button
            type="button"
            className={nativeTab === "checkin" ? styles.nativeTabActive : styles.nativeTab}
            onClick={() => setNativeTab("checkin")}
          >
            Check-in
          </button>
          <button
            type="button"
            className={nativeTab === "calendar" ? styles.nativeTabActive : styles.nativeTab}
            onClick={() => setNativeTab("calendar")}
          >
            Calendario
          </button>
          <button
            type="button"
            className={nativeTab === "settings" ? styles.nativeTabActive : styles.nativeTab}
            onClick={() => setNativeTab("settings")}
          >
            Ajustes
          </button>
        </div>

        {nativeTab === "checkin" ? (
          <div className={styles.nativeGrid}>
            <article className={styles.formCard}>
              <div className={styles.formHeader}>
                <div>
                  <span className={styles.formEyebrow}>Seleccionado</span>
                  <h4>{formatDisplayDate(selectedDate)}</h4>
                </div>
                <input
                  type="date"
                  className={styles.dateInput}
                  value={selectedDate}
                  onChange={(event) => {
                    const nextDate = event.target.value;
                    setSelectedDate(nextDate);
                    setCalendarCursor(new Date(`${nextDate}T12:00:00`));
                    setCheckinDraft(buildDraft(getLogForDate(data, nextDate)));
                  }}
                />
              </div>

              <div className={styles.quickStateRow}>
                <button type="button" className={styles.successButton} onClick={() => void handleQuickMark("no")}>
                  Sin beber
                </button>
                <button type="button" className={styles.warningButton} onClick={() => void handleQuickMark("yes")}>
                  Con consumo
                </button>
                <button type="button" className={styles.ghostButton} onClick={() => void handleClearSelectedDay()}>
                  Limpiar dia
                </button>
              </div>

              <form className={styles.checkinForm} onSubmit={handleSaveCheckin}>
                <label className={styles.field}>
                  <span>Estado del dia</span>
                  <select
                    value={checkinDraft.drank}
                    onChange={(event) =>
                      setCheckinDraft((current) => ({
                        ...current,
                        drank: event.target.value as CheckinDraft["drank"],
                      }))
                    }
                  >
                    <option value="">Sin definir</option>
                    <option value="no">Sin beber</option>
                    <option value="yes">Con consumo</option>
                  </select>
                </label>

                <div className={styles.rangeGrid}>
                  <label className={styles.field}>
                    <span>Mood: {checkinDraft.mood}/5</span>
                    <input
                      type="range"
                      min="1"
                      max="5"
                      value={checkinDraft.mood}
                      onChange={(event) =>
                        setCheckinDraft((current) => ({
                          ...current,
                          mood: Number(event.target.value),
                        }))
                      }
                    />
                  </label>
                  <label className={styles.field}>
                    <span>Craving: {checkinDraft.craving}/5</span>
                    <input
                      type="range"
                      min="1"
                      max="5"
                      value={checkinDraft.craving}
                      onChange={(event) =>
                        setCheckinDraft((current) => ({
                          ...current,
                          craving: Number(event.target.value),
                        }))
                      }
                    />
                  </label>
                </div>

                <label className={styles.field}>
                  <span>Trigger</span>
                  <input
                    type="text"
                    placeholder="Qué pasó antes o qué te activó"
                    value={checkinDraft.trigger}
                    onChange={(event) =>
                      setCheckinDraft((current) => ({
                        ...current,
                        trigger: event.target.value,
                      }))
                    }
                  />
                </label>

                <label className={styles.field}>
                  <span>Qué te ayudó</span>
                  <input
                    type="text"
                    placeholder="Qué te sostuvo hoy"
                    value={checkinDraft.helped}
                    onChange={(event) =>
                      setCheckinDraft((current) => ({
                        ...current,
                        helped: event.target.value,
                      }))
                    }
                  />
                </label>

                <label className={styles.field}>
                  <span>Nota del día</span>
                  <textarea
                    rows={4}
                    placeholder="Sensaciones, decisiones, dificultades o avances"
                    value={checkinDraft.note}
                    onChange={(event) =>
                      setCheckinDraft((current) => ({
                        ...current,
                        note: event.target.value,
                      }))
                    }
                  />
                </label>

                <div className={styles.formActions}>
                  <button type="submit" className={styles.primaryButton}>
                    Guardar check-in
                  </button>
                  <button
                    type="button"
                    className={styles.ghostButton}
                    onClick={() => setCheckinDraft(buildDraft(selectedLog))}
                  >
                    Restaurar
                  </button>
                </div>
              </form>
            </article>

            <article className={styles.sideCard}>
              <div className={styles.sideCardHeader}>
                <div>
                  <span className={styles.formEyebrow}>Lectura rápida</span>
                  <h4>Últimos registros</h4>
                </div>
                <span className={styles.badgeChip}>{recentLogs.length}</span>
              </div>

              <div className={styles.historyList}>
                {recentLogs.length === 0 ? (
                  <p className={styles.emptyState}>Aún no hay registros guardados.</p>
                ) : (
                  recentLogs.map((log) => (
                    <button
                      key={log.date}
                      type="button"
                      className={selectedDate === log.date ? styles.historyItemActive : styles.historyItem}
                      onClick={() => {
                        setSelectedDate(log.date);
                        setCalendarCursor(new Date(`${log.date}T12:00:00`));
                        setCheckinDraft(buildDraft(log));
                        setNativeTab("checkin");
                      }}
                    >
                      <div>
                        <strong>{formatDisplayDate(log.date)}</strong>
                        <p>
                          {log.drank === "no"
                            ? "Sin beber"
                            : log.drank === "yes"
                              ? "Con consumo"
                              : "Sin definir"}
                        </p>
                      </div>
                      <span>{Number(log.craving ?? 3)}/5 craving</span>
                    </button>
                  ))
                )}
              </div>
            </article>
          </div>
        ) : null}

        {nativeTab === "calendar" ? (
          <div className={styles.calendarPanel}>
            <div className={styles.calendarHeader}>
              <div>
                <span className={styles.formEyebrow}>Calendario real</span>
                <h4>
                  {MONTH_NAMES[calendarCursor.getMonth()]} {calendarCursor.getFullYear()}
                </h4>
                <p className={styles.helperText}>{monthDryDays} días sin beber este mes</p>
              </div>
              <div className={styles.calendarActions}>
                <button
                  type="button"
                  className={styles.ghostButton}
                  onClick={() => setCalendarCursor((current) => shiftMonth(current, -1))}
                >
                  Mes anterior
                </button>
                <button
                  type="button"
                  className={styles.ghostButton}
                  onClick={() => setCalendarCursor(new Date())}
                >
                  Hoy
                </button>
                <button
                  type="button"
                  className={styles.ghostButton}
                  onClick={() => setCalendarCursor((current) => shiftMonth(current, 1))}
                >
                  Mes siguiente
                </button>
              </div>
            </div>

            <div className={styles.weekdaysRow}>
              {WEEKDAY_LABELS.map((label) => (
                <span key={label}>{label}</span>
              ))}
            </div>

            <div className={styles.calendarGrid}>
              {calendarCells.map((cell) => {
                const toneClass =
                  cell.drank === "no"
                    ? styles.dayDry
                    : cell.drank === "yes"
                      ? styles.dayDrink
                      : styles.dayEmpty;
                const currentClass = cell.inMonth ? styles.dayCurrentMonth : styles.dayOutMonth;
                const selectedClass = cell.date === selectedDate ? styles.daySelected : "";
                const todayClass = cell.isToday ? styles.dayToday : "";

                return (
                  <button
                    key={cell.date}
                    type="button"
                    className={`${styles.dayCell} ${toneClass} ${currentClass} ${selectedClass} ${todayClass}`.trim()}
                    onClick={() => {
                      setSelectedDate(cell.date);
                      setCheckinDraft(buildDraft(getLogForDate(data, cell.date)));
                      setNativeTab("checkin");
                    }}
                  >
                    <strong>{cell.day}</strong>
                    <small>
                      {cell.drank === "no" ? "Limpio" : cell.drank === "yes" ? "Consumo" : "Vacío"}
                    </small>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {nativeTab === "settings" ? (
          <form className={styles.settingsForm} onSubmit={handleSaveSettings}>
            <div className={styles.settingsGrid}>
              <label className={styles.field}>
                <span>Nombre del reto</span>
                <input
                  type="text"
                  value={settingsDraft.challengeName}
                  onChange={(event) =>
                    setSettingsDraft((current) => ({
                      ...current,
                      challengeName: event.target.value,
                    }))
                  }
                />
              </label>
              <label className={styles.field}>
                <span>Fecha de inicio</span>
                <input
                  type="date"
                  value={settingsDraft.challengeStartDate}
                  onChange={(event) =>
                    setSettingsDraft((current) => ({
                      ...current,
                      challengeStartDate: event.target.value,
                    }))
                  }
                />
              </label>
              <label className={styles.field}>
                <span>Gasto diario estimado</span>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={settingsDraft.dailySpendEstimate}
                  onChange={(event) =>
                    setSettingsDraft((current) => ({
                      ...current,
                      dailySpendEstimate: event.target.value,
                    }))
                  }
                />
              </label>
              <label className={styles.field}>
                <span>Divisa</span>
                <input
                  type="text"
                  maxLength={4}
                  value={settingsDraft.currencyCode}
                  onChange={(event) =>
                    setSettingsDraft((current) => ({
                      ...current,
                      currencyCode: event.target.value.toUpperCase(),
                    }))
                  }
                />
              </label>
              <label className={styles.field}>
                <span>Días objetivo</span>
                <input
                  type="number"
                  min="7"
                  step="1"
                  value={settingsDraft.targetDays}
                  onChange={(event) =>
                    setSettingsDraft((current) => ({
                      ...current,
                      targetDays: event.target.value,
                    }))
                  }
                />
              </label>
              <label className={styles.toggleField}>
                <input
                  type="checkbox"
                  checked={settingsDraft.showMoney}
                  onChange={(event) =>
                    setSettingsDraft((current) => ({
                      ...current,
                      showMoney: event.target.checked,
                    }))
                  }
                />
                <span>Mostrar enfoque de ahorro dentro del reto</span>
              </label>
            </div>

            <div className={styles.formActions}>
              <button type="submit" className={styles.primaryButton}>
                Guardar ajustes
              </button>
            </div>
          </form>
        ) : null}
      </section>

      <section className={styles.healthCard}>
        <div className={styles.cardHeader}>
          <div>
            <p className={styles.cardEyebrow}>Beneficios por tiempo</p>
            <h3>Hitos de salud sin alcohol</h3>
          </div>
          <span className={styles.badgeChip}>{summary.streak} dias de racha</span>
        </div>
        <div className={styles.milestoneList}>
          {HEALTH_MILESTONES.map((milestone) => {
            const unlocked = summary.streak >= milestone.days;
            return (
              <article
                key={milestone.days}
                className={unlocked ? styles.milestoneUnlocked : styles.milestoneLocked}
              >
                <div className={styles.milestoneIcon}>{unlocked ? "✓" : milestone.days}</div>
                <div>
                  <strong>{milestone.title}</strong>
                  <p>{milestone.detail}</p>
                </div>
                <span className={styles.milestoneStatus}>
                  {unlocked ? "Logrado" : `en ${milestone.days - summary.streak} dias`}
                </span>
              </article>
            );
          })}
        </div>
      </section>

      <section className={styles.patternsCard}>
        <div className={styles.cardHeader}>
          <div>
            <p className={styles.cardEyebrow}>Patrones</p>
            <h3>Disparadores y apoyos</h3>
          </div>
          <span className={styles.message}>Aprende de tus check-ins para anticiparte.</span>
        </div>
        <div className={styles.patternsGrid}>
          <article>
            <h4 className={styles.patternsTitle}>Disparadores más frecuentes</h4>
            {triggerStats.length === 0 ? (
              <p className={styles.emptyState}>
                Anota el campo &quot;Trigger&quot; en tus check-ins para detectar patrones.
              </p>
            ) : (
              <div className={styles.patternList}>
                {triggerStats.map((stat) => (
                  <div key={stat.label} className={styles.patternRow}>
                    <div className={styles.patternHead}>
                      <span className={styles.patternLabel}>{stat.label}</span>
                      <span className={styles.patternCount}>
                        {stat.count}×
                        {stat.drinkCount > 0 ? (
                          <em className={styles.patternRelapse}> · {stat.drinkCount} con consumo</em>
                        ) : null}
                      </span>
                    </div>
                    <div className={styles.patternTrack}>
                      <div
                        className={styles.patternFillRisk}
                        style={{ width: `${Math.max(8, (stat.count / maxTriggerCount) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </article>

          <article>
            <h4 className={styles.patternsTitle}>Lo que más te ayuda</h4>
            {helperStats.length === 0 ? (
              <p className={styles.emptyState}>
                Anota el campo &quot;Qué te ayudó&quot; para reforzar lo que funciona.
              </p>
            ) : (
              <div className={styles.patternList}>
                {helperStats.map((stat) => (
                  <div key={stat.label} className={styles.patternRow}>
                    <div className={styles.patternHead}>
                      <span className={styles.patternLabel}>{stat.label}</span>
                      <span className={styles.patternCount}>{stat.count}×</span>
                    </div>
                    <div className={styles.patternTrack}>
                      <div
                        className={styles.patternFillGood}
                        style={{ width: `${Math.max(8, (stat.count / maxHelperCount) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </article>
        </div>
      </section>

      <section className={styles.notesCard}>
        <div className={styles.cardHeader}>
          <div>
            <p className={styles.cardEyebrow}>Ultimas notas</p>
            <h3>Diario rapido</h3>
          </div>
          <span className={styles.message}>{summary.riskLabel} · {summary.weeklyConsistency}% limpio</span>
        </div>
        {summary.recentNotes.length === 0 ? (
          <p className={styles.emptyState}>
            Cuando escribas notas en el check-in nativo o en la versión clásica, aparecerán aquí.
          </p>
        ) : (
          <div className={styles.notesList}>
            {summary.recentNotes.map((note) => (
              <article key={`${note.date}-${note.text}`} className={styles.noteItem}>
                <strong>{note.date}</strong>
                <p>{note.text}</p>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className={styles.embedCard}>
        <div className={styles.cardHeader}>
          <div>
            <p className={styles.cardEyebrow}>Fallback clásico</p>
            <h3>Experiencia original integrada</h3>
          </div>
          <button
            type="button"
            className={styles.inlineLink}
            onClick={() => setShowLegacy((current) => !current)}
          >
            {showLegacy ? "Ocultar" : "Abrir"}
          </button>
        </div>
        {showLegacy ? (
          <div className={styles.iframeWrap}>
            <iframe
              key={iframeKey}
              title="Reto sin alcohol integrado"
              src={LEGACY_APP_URL}
              className={styles.iframe}
            />
          </div>
        ) : (
          <div className={styles.legacyPlaceholder}>
            <p>La versión clásica queda como respaldo mientras migramos el reto a React nativo.</p>
            <div className={styles.formActions}>
              <button
                type="button"
                className={styles.primaryButton}
                onClick={() => {
                  setShowLegacy(true);
                  setIframeKey((current) => current + 1);
                }}
              >
                Abrir experiencia clásica
              </button>
              <a className={styles.ghostButton} href={LEGACY_APP_URL} target="_blank" rel="noreferrer">
                Abrir en pestaña aparte
              </a>
            </div>
          </div>
        )}
      </section>
    </section>
  );
}
