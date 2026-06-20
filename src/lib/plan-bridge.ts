"use client";

type WorkoutKind = "strength" | "cardio";
type CardioTargetType = "duration" | "distance";

type AssignedWorkout = {
  id: string;
  templateId: string;
  name: string;
  kind: WorkoutKind;
  cardioTargetType: CardioTargetType;
  cardioTargetValue: number | null;
  notes: string;
};

type AssignmentsByDate = Record<string, AssignedWorkout[]>;

const ASSIGNMENTS_STORAGE_KEY = "trainvic-plan-assignments-v1";

export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function isDateKey(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export function addImportedWorkoutToPlan(input: {
  dateKey?: string;
  name: string;
  notes?: string;
  cardioTargetType?: CardioTargetType;
  cardioTargetValue?: number | null;
}): { ok: true; dateKey: string } | { ok: false; error: string } {
  if (typeof window === "undefined") {
    return { ok: false, error: "No disponible fuera del navegador." };
  }

  const dateKey = input.dateKey && isDateKey(input.dateKey) ? input.dateKey : toDateKey(new Date());
  const name = input.name.trim();

  if (!name) {
    return { ok: false, error: "Nombre de entreno inválido." };
  }

  try {
    const raw = window.localStorage.getItem(ASSIGNMENTS_STORAGE_KEY);
    const current = raw ? (JSON.parse(raw) as AssignmentsByDate) : {};

    const workout: AssignedWorkout = {
      id: globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`,
      templateId: "imported-session",
      name,
      kind: "cardio",
      cardioTargetType: input.cardioTargetType ?? "duration",
      cardioTargetValue:
        typeof input.cardioTargetValue === "number" && input.cardioTargetValue > 0
          ? input.cardioTargetValue
          : null,
      notes: input.notes?.trim() ?? "",
    };

    const next: AssignmentsByDate = {
      ...current,
      [dateKey]: [...(current[dateKey] ?? []), workout],
    };
    window.localStorage.setItem(ASSIGNMENTS_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(
      new CustomEvent("trainvic-plan-assignments-updated", {
        detail: { dateKey },
      }),
    );

    return { ok: true, dateKey };
  } catch {
    return { ok: false, error: "No se pudo guardar el entreno en el plan semanal." };
  }
}
