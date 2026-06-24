"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import styles from "./sobriety-challenge-panel.module.css";
import {
  syncSobrietyFromHabitsApi,
  syncSobrietyToHabitsApi,
  SOBRIETY_UPDATED_EVENT,
} from "@/lib/sobriety-habit-sync";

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
const BREATH_LABELS = { inhala: "Inhala", manten: "Mantén", exhala: "Exhala" } as const;
const PROJECTION_HORIZONS = [30, 90, 365];

type SobrietyLog = {
  date: string;
  drank?: "yes" | "no";
  mood?: number | null;
  craving?: number | null;
  trigger?: string | null;
  helped?: string | null;
  note?: string | null;
};

type RewardGoal = {
  id: string;
  label: string;
  amount: number;
};

type SobrietySettings = {
  dailySpendEstimate?: number;
  challengeName?: string;
  challengeStartDate?: string;
  currencyCode?: string;
  showMoney?: boolean;
  targetDays?: number;
  weekStartsMonday?: boolean;
  reasons?: string[];
  cravingsResisted?: number;
  rewardGoals?: RewardGoal[];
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

function monthShortLabel(ym: string): string {
  try {
    const [year, month] = ym.split("-").map(Number);
    return new Intl.DateTimeFormat("es-ES", { month: "short", year: "2-digit" }).format(
      new Date(year, (month ?? 1) - 1, 1),
    );
  } catch {
    return ym;
  }
}

function csvEscape(value: unknown): string {
  return `"${String(value ?? "").replace(/"/g, '""')}"`;
}

function downloadFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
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

function parseDateAtStart(dateKey: string): Date {
  return new Date(`${dateKey}T00:00:00`);
}

// Momento desde el que llevas sin beber: el dia siguiente a la ultima recaida,
// o el inicio del reto, o tu primer dia seco registrado.
function computeSoberSince(logs: SobrietyLog[], settings: SobrietySettings): Date | null {
  const lastRelapse = logs
    .filter((log) => log.drank === "yes")
    .map((log) => log.date)
    .sort()
    .at(-1);
  if (lastRelapse) {
    const next = parseDateAtStart(lastRelapse);
    next.setDate(next.getDate() + 1);
    return next;
  }
  if (settings.challengeStartDate) {
    return parseDateAtStart(settings.challengeStartDate);
  }
  const firstDry = logs
    .filter((log) => log.drank === "no")
    .map((log) => log.date)
    .sort()[0];
  return firstDry ? parseDateAtStart(firstDry) : null;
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
  const importInputRef = useRef<HTMLInputElement>(null);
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
  const [now, setNow] = useState<Date | null>(null);
  const [sosOpen, setSosOpen] = useState(false);
  const [breathPhase, setBreathPhase] = useState<"inhala" | "manten" | "exhala">("inhala");
  const [reasonInput, setReasonInput] = useState("");
  const [rewardForm, setRewardForm] = useState({ label: "", amount: "" });

  useEffect(() => {
    // Al abrir el Reto, importa los dias de "Sin Alcohol" marcados en Habitos.
    void syncSobrietyFromHabitsApi();
  }, []);

  useEffect(() => {
    const tick = () => setNow(new Date());
    const immediate = window.setTimeout(tick, 0);
    const intervalId = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(immediate);
      window.clearInterval(intervalId);
    };
  }, []);

  useEffect(() => {
    if (!sosOpen) {
      return;
    }
    // Ciclo de respiracion 4-4-4 sincronizado con la animacion del circulo.
    const phases = ["inhala", "manten", "exhala"] as const;
    let index = 0;
    const apply = () => setBreathPhase(phases[index % phases.length]);
    const immediate = window.setTimeout(apply, 0);
    const intervalId = window.setInterval(() => {
      index += 1;
      apply();
    }, 4000);
    return () => {
      window.clearTimeout(immediate);
      window.clearInterval(intervalId);
    };
  }, [sosOpen]);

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

  const weekdayStats = useMemo(() => {
    const stats = WEEKDAY_LABELS.map((label) => ({ label, dry: 0, drink: 0 }));
    for (const log of data.logs) {
      if (!log.drank) {
        continue;
      }
      const index = (new Date(`${log.date}T00:00:00`).getDay() + 6) % 7;
      if (log.drank === "no") {
        stats[index].dry += 1;
      } else {
        stats[index].drink += 1;
      }
    }
    return stats;
  }, [data.logs]);

  const moneyByMonth = useMemo(() => {
    const spend = Number(data.settings.dailySpendEstimate ?? 0) || 0;
    const dryByMonth = new Map<string, number>();
    for (const log of data.logs) {
      if (log.drank !== "no") {
        continue;
      }
      const ym = log.date.slice(0, 7);
      dryByMonth.set(ym, (dryByMonth.get(ym) ?? 0) + 1);
    }
    return [...dryByMonth.entries()]
      .sort(([left], [right]) => left.localeCompare(right))
      .slice(-6)
      .map(([ym, dryDays]) => ({
        ym,
        label: monthShortLabel(ym),
        dryDays,
        money: dryDays * spend,
      }));
  }, [data.logs, data.settings.dailySpendEstimate]);
  const maxMonthMoney = Math.max(...moneyByMonth.map((item) => item.money), 1);

  const soberSince = useMemo(
    () => computeSoberSince(data.logs, data.settings),
    [data.logs, data.settings],
  );
  const elapsed = now && soberSince ? Math.max(0, now.getTime() - soberSince.getTime()) : null;
  const counter = useMemo(() => {
    if (elapsed === null) {
      return null;
    }
    const totalSeconds = Math.floor(elapsed / 1000);
    return {
      days: Math.floor(totalSeconds / 86400),
      hours: Math.floor((totalSeconds % 86400) / 3600),
      minutes: Math.floor((totalSeconds % 3600) / 60),
      seconds: totalSeconds % 60,
    };
  }, [elapsed]);

  const reasons = data.settings.reasons ?? [];
  const cravingsResisted = data.settings.cravingsResisted ?? 0;
  const rewardGoals = useMemo(
    () => [...(data.settings.rewardGoals ?? [])].sort((left, right) => left.amount - right.amount),
    [data.settings.rewardGoals],
  );

  const heatmap = useMemo(() => {
    const byDate = new Map(
      data.logs.filter((log) => log.drank).map((log) => [log.date, log.drank] as const),
    );
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayIndex = (today.getDay() + 6) % 7;
    const lastMonday = new Date(today);
    lastMonday.setDate(today.getDate() - todayIndex);
    const startMonday = new Date(lastMonday);
    startMonday.setDate(lastMonday.getDate() - 52 * 7);

    const cells: Array<{ date: string; drank: "yes" | "no" | null; future: boolean }> = [];
    for (let index = 0; index < 53 * 7; index += 1) {
      const date = new Date(startMonday);
      date.setDate(startMonday.getDate() + index);
      const key = getTodayKey(date);
      cells.push({
        date: key,
        drank: byDate.get(key) ?? null,
        future: date.getTime() > today.getTime(),
      });
    }
    return cells;
  }, [data.logs]);
  const heatmapDryDays = heatmap.filter((cell) => cell.drank === "no").length;

  const dailySpend = Number(data.settings.dailySpendEstimate ?? 0) || 0;
  const projection = PROJECTION_HORIZONS.map((horizon) => ({
    horizon,
    dryDays: summary.streak + horizon,
    savings: summary.moneySaved + horizon * dailySpend,
  }));

  const milestoneToday = counter ? BADGE_DAYS.includes(counter.days) : false;
  const nextMilestone = counter ? (BADGE_DAYS.find((days) => days > counter.days) ?? null) : null;

  function exportJson() {
    downloadFile(
      `reto-sin-alcohol-${getTodayKey()}.json`,
      JSON.stringify(data, null, 2),
      "application/json",
    );
    setMessage("Progreso exportado como JSON.");
  }

  async function handleImportFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }
    try {
      const parsed = JSON.parse(await file.text()) as Partial<SobrietyData>;
      const importedLogs = Array.isArray(parsed.logs) ? parsed.logs.map(normalizeLog) : [];
      if (importedLogs.length === 0 && !parsed.settings) {
        setMessage("El archivo no contiene datos del reto.");
        return;
      }
      // Fusion por fecha: los registros importados sustituyen a los del mismo dia.
      const byDate = new Map<string, SobrietyLog>();
      for (const log of data.logs) {
        byDate.set(log.date, log);
      }
      for (const log of importedLogs) {
        byDate.set(log.date, log);
      }
      const nextData: SobrietyData = {
        settings: { ...DEFAULT_SOBRIETY_SETTINGS, ...data.settings, ...(parsed.settings ?? {}) },
        logs: [...byDate.values()],
      };
      await persist(nextData, `Importados ${importedLogs.length} registros del archivo.`);
    } catch {
      setMessage("No se pudo leer el archivo JSON.");
    }
  }

  function exportCsv() {
    const header = ["fecha", "estado", "mood", "craving", "trigger", "que_ayudo", "nota"];
    const rows = [...data.logs]
      .sort((left, right) => (left.date < right.date ? -1 : 1))
      .map((log) =>
        [
          log.date,
          log.drank ?? "",
          log.mood ?? "",
          log.craving ?? "",
          csvEscape(log.trigger),
          csvEscape(log.helped),
          csvEscape(log.note),
        ].join(","),
      );
    downloadFile(
      `reto-sin-alcohol-${getTodayKey()}.csv`,
      [header.join(","), ...rows].join("\n"),
      "text/csv;charset=utf-8",
    );
    setMessage("Progreso exportado como CSV.");
  }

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

  async function updateSettings(patch: Partial<SobrietySettings>, nextMessage: string) {
    await persist({ ...data, settings: { ...data.settings, ...patch } }, nextMessage);
  }

  async function addReason() {
    const text = reasonInput.trim();
    if (!text) {
      return;
    }
    await updateSettings({ reasons: [...reasons, text] }, "Motivo añadido.");
    setReasonInput("");
  }

  async function removeReason(index: number) {
    await updateSettings(
      { reasons: reasons.filter((_, position) => position !== index) },
      "Motivo eliminado.",
    );
  }

  async function resolveCraving() {
    await updateSettings(
      { cravingsResisted: cravingsResisted + 1 },
      "¡Antojo superado! Cada vez que lo cruzas, eres más fuerte.",
    );
  }

  async function addRewardGoal() {
    const label = rewardForm.label.trim();
    const amount = Number(rewardForm.amount);
    if (!label || !Number.isFinite(amount) || amount <= 0) {
      setMessage("Indica nombre e importe (€) de la meta.");
      return;
    }
    await updateSettings(
      {
        rewardGoals: [
          ...rewardGoals,
          { id: globalThis.crypto.randomUUID(), label, amount: Math.round(amount) },
        ],
      },
      "Meta de recompensa añadida.",
    );
    setRewardForm({ label: "", amount: "" });
  }

  async function removeRewardGoal(id: string) {
    await updateSettings(
      { rewardGoals: rewardGoals.filter((goal) => goal.id !== id) },
      "Meta eliminada.",
    );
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

      <section
        className={milestoneToday ? `${styles.counterCard} ${styles.counterCelebrate}` : styles.counterCard}
      >
        <div className={styles.counterMain}>
          <p className={styles.cardEyebrow}>Tiempo sin beber</p>
          {counter ? (
            <div className={styles.counterDigits}>
              <span>
                <strong>{counter.days}</strong>
                <small>días</small>
              </span>
              <span>
                <strong>{String(counter.hours).padStart(2, "0")}</strong>
                <small>h</small>
              </span>
              <span>
                <strong>{String(counter.minutes).padStart(2, "0")}</strong>
                <small>min</small>
              </span>
              <span>
                <strong>{String(counter.seconds).padStart(2, "0")}</strong>
                <small>s</small>
              </span>
            </div>
          ) : (
            <p className={styles.helperText}>
              Marca un día sin beber o define la fecha de inicio para arrancar el contador.
            </p>
          )}
          {counter && soberSince ? (
            <p className={styles.soberSince}>
              Sin beber desde el {formatDisplayDate(getTodayKey(soberSince))}
            </p>
          ) : null}
          {counter && milestoneToday ? (
            <p className={styles.milestoneCelebrate}>🎉 ¡Hito de {counter.days} días alcanzado!</p>
          ) : counter && nextMilestone ? (
            <p className={styles.nextMilestone}>
              Próximo hito: {nextMilestone} días · faltan {nextMilestone - counter.days}
            </p>
          ) : null}
        </div>
        <button
          type="button"
          className={styles.sosButton}
          onClick={() => setSosOpen((current) => !current)}
        >
          {sosOpen ? "Cerrar SOS" : "Tengo antojo · SOS"}
        </button>
      </section>

      {sosOpen ? (
        <section className={styles.sosCard}>
          <div className={styles.cardHeader}>
            <div>
              <p className={styles.cardEyebrow}>Gestión de antojo</p>
              <h3>Respira, recuerda por qué, y deja pasar la ola</h3>
            </div>
            <span className={styles.badgeChip}>{cravingsResisted} superados</span>
          </div>
          <div className={styles.sosGrid}>
            <div className={styles.breathBox}>
              <div className={styles.breathCircle} data-phase={breathPhase}>
                <span>{BREATH_LABELS[breathPhase]}</span>
              </div>
              <p className={styles.helperText}>
                Inhala 4s · mantén 4s · exhala 4s. El antojo es una ola: sube y baja en pocos
                minutos.
              </p>
            </div>
            <div className={styles.reasonsBox}>
              <p className={styles.formEyebrow}>Tus motivos para dejarlo</p>
              {reasons.length === 0 ? (
                <p className={styles.emptyState}>
                  Añade motivos personales para recordarlos justo en estos momentos.
                </p>
              ) : (
                <ul className={styles.reasonList}>
                  {reasons.map((reason, index) => (
                    <li key={`${reason}-${index}`}>
                      <span>{reason}</span>
                      <button
                        type="button"
                        className={styles.reasonRemove}
                        onClick={() => void removeReason(index)}
                        aria-label="Quitar motivo"
                      >
                        ×
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <div className={styles.reasonForm}>
                <input
                  type="text"
                  value={reasonInput}
                  placeholder="Ej: dormir mejor, ahorrar, mi familia..."
                  onChange={(event) => setReasonInput(event.target.value)}
                />
                <button
                  type="button"
                  className={styles.ghostButton}
                  onClick={() => void addReason()}
                >
                  Añadir
                </button>
              </div>
            </div>
          </div>
          <button
            type="button"
            className={styles.successButton}
            onClick={() => void resolveCraving()}
          >
            Antojo superado ✓
          </button>
        </section>
      ) : null}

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

      <section className={styles.rewardsCard}>
        <div className={styles.cardHeader}>
          <div>
            <p className={styles.cardEyebrow}>Recompensas</p>
            <h3>Metas con tu ahorro</h3>
          </div>
          <span className={styles.badgeChip}>
            {summary.moneySaved.toFixed(0)} {getCurrencySymbol(summary.currencyCode)} ahorrados
          </span>
        </div>
        {rewardGoals.length === 0 ? (
          <p className={styles.emptyState}>
            Crea metas (p. ej. unos auriculares) y observa cómo tu ahorro avanza hacia ellas.
          </p>
        ) : (
          <div className={styles.rewardList}>
            {rewardGoals.map((goal) => {
              const ratio = goal.amount > 0 ? Math.min(summary.moneySaved / goal.amount, 1) : 0;
              const reached = summary.moneySaved >= goal.amount;
              const remaining = goal.amount - summary.moneySaved;
              const daysToGo =
                !reached && dailySpend > 0 && remaining > 0
                  ? Math.ceil(remaining / dailySpend)
                  : null;
              return (
                <div key={goal.id} className={styles.rewardRow}>
                  <div className={styles.rewardHead}>
                    <strong>{goal.label}</strong>
                    <span className={styles.rewardMeta}>
                      {Math.min(summary.moneySaved, goal.amount).toFixed(0)}/{goal.amount}{" "}
                      {getCurrencySymbol(summary.currencyCode)}
                      {reached ? (
                        <em className={styles.rewardDone}> · ¡conseguido!</em>
                      ) : (
                        `${` · ${Math.round(ratio * 100)}%`}${daysToGo !== null ? ` · en ~${daysToGo} días` : ""}`
                      )}
                    </span>
                    <button
                      type="button"
                      className={styles.reasonRemove}
                      onClick={() => void removeRewardGoal(goal.id)}
                      aria-label="Quitar meta"
                    >
                      ×
                    </button>
                  </div>
                  <div className={styles.track}>
                    <div className={styles.fill} style={{ width: `${Math.max(4, ratio * 100)}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
        <div className={styles.rewardForm}>
          <input
            type="text"
            placeholder="Recompensa (ej: auriculares)"
            value={rewardForm.label}
            onChange={(event) => setRewardForm((current) => ({ ...current, label: event.target.value }))}
          />
          <input
            type="number"
            min="1"
            placeholder="€"
            value={rewardForm.amount}
            onChange={(event) =>
              setRewardForm((current) => ({ ...current, amount: event.target.value }))
            }
          />
          <button type="button" className={styles.primaryButton} onClick={() => void addRewardGoal()}>
            Añadir meta
          </button>
        </div>
      </section>

      <section className={styles.projectionCard}>
        <div className={styles.cardHeader}>
          <div>
            <p className={styles.cardEyebrow}>Proyección</p>
            <h3>Si mantienes el ritmo</h3>
          </div>
          <span className={styles.message}>Días secos y ahorro estimados a futuro.</span>
        </div>
        <div className={styles.projectionGrid}>
          {projection.map((item) => (
            <article key={item.horizon} className={styles.projectionItem}>
              <span>En {item.horizon} días</span>
              <strong>{item.dryDays} días secos</strong>
              <small>
                {Math.round(item.savings)} {getCurrencySymbol(summary.currencyCode)} ahorrados
              </small>
            </article>
          ))}
        </div>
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

      <section className={styles.analyticsCard}>
        <div className={styles.cardHeader}>
          <div>
            <p className={styles.cardEyebrow}>Análisis</p>
            <h3>Riesgo por día y ahorro</h3>
          </div>
          <div className={styles.exportRow}>
            <button type="button" className={styles.ghostButton} onClick={exportCsv}>
              Exportar CSV
            </button>
            <button type="button" className={styles.ghostButton} onClick={exportJson}>
              Exportar JSON
            </button>
            <button
              type="button"
              className={styles.ghostButton}
              onClick={() => importInputRef.current?.click()}
            >
              Importar JSON
            </button>
            <input
              ref={importInputRef}
              type="file"
              accept="application/json"
              className={styles.hiddenInput}
              onChange={handleImportFile}
            />
          </div>
        </div>

        <div className={styles.analyticsGrid}>
          <article>
            <h4 className={styles.patternsTitle}>Riesgo por día de la semana</h4>
            {weekdayStats.some((day) => day.dry + day.drink > 0) ? (
              <>
                <svg
                  viewBox="0 0 220 92"
                  className={styles.analyticsChart}
                  role="img"
                  aria-label="Registros por dia de la semana, parte verde sin beber y roja con consumo"
                >
                  {(() => {
                    const baseY = 72;
                    const topY = 10;
                    const h = baseY - topY;
                    const slot = 220 / 7;
                    const barWidth = 16;
                    const maxTotal = Math.max(
                      ...weekdayStats.map((day) => day.dry + day.drink),
                      1,
                    );
                    return weekdayStats.map((day, index) => {
                      const x = index * slot + (slot - barWidth) / 2;
                      const dryH = (day.dry / maxTotal) * h;
                      const drinkH = (day.drink / maxTotal) * h;
                      return (
                        <g key={day.label}>
                          {dryH > 0 ? (
                            <rect
                              x={x}
                              y={baseY - dryH}
                              width={barWidth}
                              height={dryH}
                              rx={2}
                              fill="#34d399"
                            />
                          ) : null}
                          {drinkH > 0 ? (
                            <rect
                              x={x}
                              y={baseY - dryH - drinkH}
                              width={barWidth}
                              height={drinkH}
                              rx={2}
                              fill="#f87171"
                            />
                          ) : null}
                          <text x={x + barWidth / 2} y={86} className={styles.chartAxisLabel}>
                            {day.label}
                          </text>
                        </g>
                      );
                    });
                  })()}
                </svg>
                <div className={styles.legendRow}>
                  <span className={styles.legendMood}>● Sin beber</span>
                  <span className={styles.legendCraving} style={{ color: "#f87171" }}>
                    ● Con consumo
                  </span>
                </div>
              </>
            ) : (
              <p className={styles.emptyState}>Registra algunos días para ver tu patrón semanal.</p>
            )}
          </article>

          <article>
            <h4 className={styles.patternsTitle}>
              Ahorro por mes ({getCurrencySymbol(summary.currencyCode)})
            </h4>
            {moneyByMonth.length > 0 ? (
              <svg
                viewBox="0 0 220 100"
                className={styles.analyticsChart}
                role="img"
                aria-label="Ahorro estimado por mes"
              >
                {(() => {
                  const baseY = 74;
                  const topY = 24;
                  const h = baseY - topY;
                  const slot = 220 / moneyByMonth.length;
                  const barWidth = Math.min(30, slot - 10);
                  return moneyByMonth.map((month, index) => {
                    const x = index * slot + (slot - barWidth) / 2;
                    const barHeight = Math.max((month.money / maxMonthMoney) * h, 2);
                    return (
                      <g key={month.ym}>
                        <text
                          x={x + barWidth / 2}
                          y={baseY - barHeight - 4}
                          className={styles.chartValueLabel}
                        >
                          {Math.round(month.money)}
                        </text>
                        <rect
                          x={x}
                          y={baseY - barHeight}
                          width={barWidth}
                          height={barHeight}
                          rx={3}
                          fill="#22d3ee"
                        />
                        <text x={x + barWidth / 2} y={90} className={styles.chartAxisLabel}>
                          {month.label}
                        </text>
                      </g>
                    );
                  });
                })()}
              </svg>
            ) : (
              <p className={styles.emptyState}>
                Marca días sin beber y configura tu gasto diario para ver el ahorro.
              </p>
            )}
          </article>
        </div>
      </section>

      <section className={styles.heatmapCard}>
        <div className={styles.cardHeader}>
          <div>
            <p className={styles.cardEyebrow}>Año</p>
            <h3>Mapa de días secos (último año)</h3>
          </div>
          <span className={styles.badgeChip}>{heatmapDryDays} días limpios</span>
        </div>
        <div className={styles.heatmapScroll}>
          <div className={styles.heatmapGrid}>
            {heatmap.map((cell) => (
              <span
                key={cell.date}
                className={
                  cell.future
                    ? styles.heatFuture
                    : cell.drank === "no"
                      ? styles.heatDry
                      : cell.drank === "yes"
                        ? styles.heatDrink
                        : styles.heatEmpty
                }
                title={`${cell.date}${
                  cell.drank === "no"
                    ? " · sin beber"
                    : cell.drank === "yes"
                      ? " · con consumo"
                      : ""
                }`}
              />
            ))}
          </div>
        </div>
        <div className={styles.legendRow}>
          <span className={styles.legendMood}>● Sin beber</span>
          <span style={{ color: "#f87171", fontWeight: 600 }}>● Con consumo</span>
          <span style={{ color: "rgba(226, 232, 240, 0.5)", fontWeight: 600 }}>● Sin registro</span>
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
