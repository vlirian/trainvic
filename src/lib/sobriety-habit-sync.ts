"use client";

const SOBRIETY_STORAGE_KEY = "retoSinAlcoholData";
const SOBRIETY_SYNC_MARKER_KEY = "trainvic-sobriety-habit-sync-v1";

export const SOBRIETY_UPDATED_EVENT = "trainvic:sobriety-updated";
export const HABITS_UPDATED_EVENT = "trainvic:habits-updated";
export const SOBRIETY_HABIT_ID = "sin_alcohol";

type SobrietyLog = {
  date: string;
  drank?: "yes" | "no";
  mood?: number;
  craving?: number;
  trigger?: string;
  helped?: string;
  note?: string;
};

type SobrietyData = {
  settings?: Record<string, unknown>;
  logs?: SobrietyLog[];
};

type SyncMarker = Record<string, "yes" | "no">;

function readSobrietyData(): SobrietyData {
  if (typeof window === "undefined") {
    return { logs: [] };
  }

  try {
    const raw = window.localStorage.getItem(SOBRIETY_STORAGE_KEY);
    if (!raw) {
      return { logs: [] };
    }
    const parsed = JSON.parse(raw) as SobrietyData;
    return {
      ...parsed,
      logs: Array.isArray(parsed.logs) ? parsed.logs : [],
    };
  } catch {
    return { logs: [] };
  }
}

function writeSobrietyData(data: SobrietyData) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(SOBRIETY_STORAGE_KEY, JSON.stringify(data));
  window.dispatchEvent(new CustomEvent(SOBRIETY_UPDATED_EVENT));
}

function readSyncMarker(): SyncMarker {
  if (typeof window === "undefined") {
    return {};
  }

  try {
    const raw = window.localStorage.getItem(SOBRIETY_SYNC_MARKER_KEY);
    if (!raw) {
      return {};
    }
    const parsed = JSON.parse(raw) as SyncMarker;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeSyncMarker(marker: SyncMarker) {
  if (typeof window === "undefined") {
    return;
  }
  window.localStorage.setItem(SOBRIETY_SYNC_MARKER_KEY, JSON.stringify(marker));
}

export function syncSobrietyFromHabit(date: string, completed: boolean) {
  if (typeof window === "undefined") {
    return;
  }

  const data = readSobrietyData();
  const logs = Array.isArray(data.logs) ? [...data.logs] : [];
  const index = logs.findIndex((entry) => entry.date === date);
  const nextDrank: "yes" | "no" = completed ? "no" : "yes";

  if (index >= 0) {
    logs[index] = {
      ...logs[index],
      drank: nextDrank,
      mood: Number(logs[index].mood || 3),
      craving: Number(logs[index].craving || 3),
    };
  } else {
    logs.push({
      date,
      drank: nextDrank,
      mood: 3,
      craving: 3,
      trigger: "",
      helped: "",
      note: "",
    });
  }

  writeSobrietyData({
    ...data,
    logs,
  });
}

// Reconciliacion inversa: vuelca al Reto los dias en que el habito "Sin Alcohol"
// esta marcado como cumplido, para no tener que repetir el registro. Solo anade
// (drank = "no") en dias sin entrada o con estado sin definir; nunca pisa un
// "yes" registrado explicitamente en el Reto.
export async function syncSobrietyFromHabitsApi() {
  if (typeof window === "undefined") {
    return;
  }

  let payload: {
    habits?: Array<{ id: string; logs?: Array<{ date: string; completed: boolean }> }>;
  };
  try {
    const response = await fetch(`/api/habits?days=365&t=${Date.now()}`, { cache: "no-store" });
    if (!response.ok) {
      return;
    }
    payload = await response.json();
  } catch {
    return;
  }

  const habit = payload.habits?.find((entry) => entry.id === SOBRIETY_HABIT_ID);
  if (!habit?.logs) {
    return;
  }

  const data = readSobrietyData();
  const logs = Array.isArray(data.logs) ? [...data.logs] : [];
  const byDate = new Map(logs.map((log) => [log.date, log] as const));
  let changed = false;

  for (const log of habit.logs) {
    if (!log.completed) {
      continue;
    }
    const existing = byDate.get(log.date);
    if (!existing) {
      const entry: SobrietyLog = {
        date: log.date,
        drank: "no",
        mood: 3,
        craving: 3,
        trigger: "",
        helped: "",
        note: "",
      };
      logs.push(entry);
      byDate.set(log.date, entry);
      changed = true;
    } else if (existing.drank !== "no" && existing.drank !== "yes") {
      existing.drank = "no";
      changed = true;
    }
  }

  if (changed) {
    writeSobrietyData({ ...data, logs });
  }
}

export async function syncSobrietyToHabitsApi() {
  if (typeof window === "undefined") {
    return;
  }

  const data = readSobrietyData();
  const logs = Array.isArray(data.logs) ? data.logs : [];
  const currentMarker = readSyncMarker();
  const currentState = new Map<string, "yes" | "no">();

  for (const log of logs) {
    if (!log?.date || (log.drank !== "yes" && log.drank !== "no")) {
      continue;
    }
    currentState.set(log.date, log.drank);
  }

  const updates: Array<{ habitId: string; date: string; completed: boolean }> = [];

  for (const [date, drank] of currentState.entries()) {
    if (currentMarker[date] !== drank) {
      updates.push({
        habitId: SOBRIETY_HABIT_ID,
        date,
        completed: drank === "no",
      });
    }
  }

  for (const [date] of Object.entries(currentMarker)) {
    if (!currentState.has(date)) {
      updates.push({
        habitId: SOBRIETY_HABIT_ID,
        date,
        completed: false,
      });
    }
  }

  if (updates.length === 0) {
    return;
  }

  const response = await fetch("/api/habits", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ updates }),
  });

  if (!response.ok) {
    return;
  }

  const nextMarker: SyncMarker = {};
  for (const [date, drank] of currentState.entries()) {
    nextMarker[date] = drank;
  }
  writeSyncMarker(nextMarker);
  window.dispatchEvent(new CustomEvent(HABITS_UPDATED_EVENT));
}
