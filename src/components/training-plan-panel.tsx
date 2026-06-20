"use client";

import Image from "next/image";
import { useDeferredValue, useEffect, useMemo, useState } from "react";

import styles from "./training-plan-panel.module.css";

type Exercise = {
  id: string;
  name: string;
  sets: string;
  notes: string;
  imageQuery: string;
};

type Session = {
  id: string;
  label: string;
};

type StrengthKey = "A" | "B" | "C" | "D";

type DayPlan = {
  id: string;
  day: string;
  focus: "Fuerza" | "Cardio" | "Mixto" | "Descanso";
  sessions: Session[];
  effort: string;
  strengthKey?: StrengthKey;
};

type StrengthTemplate = {
  title: string;
  exercises: Exercise[];
};

type CalendarMode = "week" | "month";
type WorkoutKind = "strength" | "cardio";
type CardioTargetType = "duration" | "distance";

// Registro de carga por ejercicio y dia para forzar la sobrecarga progresiva:
// guardamos la serie tope (peso x reps) y la comparamos con la semana anterior.
type StrengthLog = {
  weightKg: number | null;
  reps: number | null;
  updatedAt: string;
};
type StrengthLogsByKey = Record<string, StrengthLog>;

type WorkoutTemplate = {
  id: string;
  name: string;
  kind: WorkoutKind;
  icon: string;
  description: string;
  exercisePreview: string[];
  defaultMinutes?: number;
  defaultKm?: number;
};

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
type RemovedDefaultsByDate = Record<
  string,
  {
    sessions: string[];
    exercises: string[];
  }
>;
type CatalogFilter = "all" | WorkoutKind;
type AssignedViewFilter = "all" | "strength" | "cardio" | "pending" | "done";
type DayPreset = {
  id: string;
  name: string;
  description: string;
  workouts: Array<{
    templateId: string;
    cardioTargetType?: CardioTargetType;
    cardioTargetValue?: number;
    notes?: string;
  }>;
};

const STORAGE_KEY = "trainvic-plan-checks-v3";
const ASSIGNMENTS_STORAGE_KEY = "trainvic-plan-assignments-v1";
const REMOVED_DEFAULTS_STORAGE_KEY = "trainvic-plan-removed-defaults-v1";
const STRENGTH_LOGS_STORAGE_KEY = "trainvic-plan-strength-logs-v1";
const DAY_MS = 24 * 60 * 60 * 1000;

const workoutCatalog: WorkoutTemplate[] = [
  {
    id: "fuerza-full-body-pesas",
    name: "Fuerza Full Body (pesas)",
    kind: "strength",
    icon: "🏋️",
    description: "Sesión completa de fuerza 45-60 min.",
    exercisePreview: [
      "Press banca 4x6-8",
      "Dominadas 4x5-8",
      "Sentadilla goblet 3x8-10",
      "Peso muerto rumano 3x8-10",
    ],
  },
  {
    id: "fuerza-core-movilidad",
    name: "Fuerza + Core + Movilidad",
    kind: "strength",
    icon: "🧘",
    description: "Carga media con foco en estabilidad y movilidad.",
    exercisePreview: [
      "Plancha frontal/lateral 3 rondas",
      "Dead bug 3x10",
      "Hip thrust 3x12",
      "Movilidad cadera/hombro 12-15 min",
    ],
  },
  {
    id: "fuerza-dominadas-press",
    name: "Fuerza tren superior",
    kind: "strength",
    icon: "💪",
    description: "Empuje y tracción para torso y brazos.",
    exercisePreview: [
      "Dominadas 4x5-8",
      "Press militar 4x6-8",
      "Remo mancuerna 4x8-10",
      "Fondos o press inclinado 3x10",
    ],
  },
  {
    id: "fuerza-piernas",
    name: "Rutina Piernas",
    kind: "strength",
    icon: "🦵",
    description: "Base de fuerza de tren inferior.",
    exercisePreview: [
      "Sentadilla goblet 4x8",
      "Zancada búlgara 3x10/pierna",
      "Peso muerto KB 4x8",
      "Step-up banco 3x10/pierna",
    ],
  },
  {
    id: "fuerza-core",
    name: "Rutina Core",
    kind: "strength",
    icon: "🧱",
    description: "Estabilidad central y prevención de lesiones.",
    exercisePreview: [
      "Plancha 4x40s",
      "Side plank 3x30s/lado",
      "Pallof press 3x12",
      "Crunch banco / ab-wheel 3x12",
    ],
  },
  {
    id: "fuerza-brazos",
    name: "Rutina Brazos",
    kind: "strength",
    icon: "🏋️‍♂️",
    description: "Hipertrofia y fuerza específica de brazos.",
    exercisePreview: [
      "Curl mancuerna 4x10",
      "Curl martillo 3x12",
      "Press francés 4x10",
      "Extensión tríceps 3x12",
    ],
  },
  {
    id: "fuerza-espalda",
    name: "Rutina Espalda",
    kind: "strength",
    icon: "🪽",
    description: "Potencia de tracción y control escapular.",
    exercisePreview: [
      "Dominadas supinas 4x6",
      "Remo unilateral 4x10",
      "Remo renegado 3x8/lado",
      "Face pull banda 3x15",
    ],
  },
  {
    id: "fuerza-pecho",
    name: "Rutina Pecho",
    kind: "strength",
    icon: "🛡️",
    description: "Trabajo principal de empuje horizontal.",
    exercisePreview: [
      "Press banca 5x5",
      "Press inclinado mancuerna 4x8",
      "Flexiones 3xAMRAP",
      "Aperturas mancuernas 3x12",
    ],
  },
  {
    id: "fuerza-hombros",
    name: "Rutina Hombros",
    kind: "strength",
    icon: "🎯",
    description: "Deltoides y estabilidad de cintura escapular.",
    exercisePreview: [
      "Press militar 4x6-8",
      "Elevación lateral 4x12",
      "Pájaros 3x12",
      "Carry unilateral 3x40m",
    ],
  },
  {
    id: "fuerza-gluteos",
    name: "Rutina Glúteos",
    kind: "strength",
    icon: "🍑",
    description: "Cadera dominante y fuerza de extensión.",
    exercisePreview: [
      "Hip thrust 5x8",
      "Puente glúteo 3x15",
      "Peso muerto rumano 4x8",
      "Sentadilla sumo 3x10",
    ],
  },
  {
    id: "cardio-z2",
    name: "Cardio Z2",
    kind: "cardio",
    icon: "🚴",
    description: "Base aeróbica continua controlada.",
    exercisePreview: [
      "Calentamiento 10 min",
      "Z2 estable 30-60 min",
      "Cadencia fluida 85-95 rpm",
      "Enfriamiento 8 min",
    ],
    defaultMinutes: 45,
    defaultKm: 15,
  },
  {
    id: "cardio-tempo",
    name: "Cardio Tempo",
    kind: "cardio",
    icon: "⚡",
    description: "Trabajo de umbral aeróbico/tempo.",
    exercisePreview: [
      "Calentamiento 12 min",
      "3x10 min tempo",
      "Recuperación 4 min entre bloques",
      "Vuelta a calma 10 min",
    ],
    defaultMinutes: 50,
    defaultKm: 12,
  },
  {
    id: "cardio-intervalos",
    name: "Cardio Intervalos",
    kind: "cardio",
    icon: "📈",
    description: "Series cortas/medias para mejorar VO2.",
    exercisePreview: [
      "Calentamiento 15 min",
      "6x3 min fuerte",
      "3 min suaves entre series",
      "Enfriamiento 10 min",
    ],
    defaultMinutes: 40,
    defaultKm: 10,
  },
  {
    id: "cardio-recuperacion",
    name: "Cardio recuperación",
    kind: "cardio",
    icon: "🫁",
    description: "Activación ligera sin fatiga residual.",
    exercisePreview: [
      "Rodaje suave 25-35 min",
      "Pulso bajo estable",
      "Movilidad post 8 min",
      "Respiración controlada",
    ],
    defaultMinutes: 30,
    defaultKm: 8,
  },
  {
    id: "cardio-fondo-2h",
    name: "Cardio de fondo 2h",
    kind: "cardio",
    icon: "⏱️",
    description: "Sesión larga de resistencia aeróbica.",
    exercisePreview: [
      "Z2 continua 120 min",
      "Toma hidratos cada 30-40 min",
      "Hidratación constante",
      "Últimos 20 min técnica fina",
    ],
    defaultMinutes: 120,
    defaultKm: 40,
  },
  {
    id: "cardio-fondo-3h",
    name: "Cardio de fondo 3h",
    kind: "cardio",
    icon: "🛣️",
    description: "Tirada endurance prolongada.",
    exercisePreview: [
      "Z2 estable 180 min",
      "2 bloques de 15 min tempo suave",
      "Nutrición cada 35 min",
      "Cadencia uniforme y economía",
    ],
    defaultMinutes: 180,
    defaultKm: 60,
  },
  {
    id: "cardio-fondo-4h",
    name: "Cardio de fondo 4h",
    kind: "cardio",
    icon: "🏔️",
    description: "Fondo ultra para resistencia específica.",
    exercisePreview: [
      "Z2 240 min progresiva",
      "Gestión de ritmo por bloques",
      "Estrategia de hidratación completa",
      "Enfriamiento amplio 15 min",
    ],
    defaultMinutes: 240,
    defaultKm: 80,
  },
  {
    id: "cardio-remate-pesas",
    name: "Remate post-pesas (bici)",
    kind: "cardio",
    icon: "🚴",
    description: "20-30 min moderados en bici tras la fuerza para sumar gasto sin impacto.",
    exercisePreview: [
      "Arranque suave 5 min",
      "Ritmo moderado constante 15-20 min",
      "Cadencia fluida 85-95 rpm",
      "Vuelta a la calma 3-5 min",
    ],
    defaultMinutes: 25,
    defaultKm: 9,
  },
  {
    id: "cardio-ruta-activa",
    name: "Ruta activa (bici)",
    kind: "cardio",
    icon: "🚵",
    description: "60-90 min de ciclismo en días sin pesas (miércoles o fin de semana).",
    exercisePreview: [
      "Calentamiento 10 min",
      "Z2 continua 50-75 min",
      "Hidratación cada 30-40 min",
      "Enfriamiento 8 min",
    ],
    defaultMinutes: 75,
    defaultKm: 30,
  },
];

const dayPresets: DayPreset[] = [
  {
    id: "doble-mixto",
    name: "Doble sesión mixta",
    description: "Fuerza + cardio suave en el mismo día.",
    workouts: [
      { templateId: "fuerza-full-body-pesas" },
      {
        templateId: "cardio-z2",
        cardioTargetType: "duration",
        cardioTargetValue: 40,
        notes: "Mantener Z2 estable y técnica eficiente.",
      },
    ],
  },
  {
    id: "fondo-largo",
    name: "Día de fondo",
    description: "Bloque largo aeróbico para resistencia.",
    workouts: [
      {
        templateId: "cardio-fondo-3h",
        cardioTargetType: "duration",
        cardioTargetValue: 180,
        notes: "Nutrición/hidratación desde minuto 45.",
      },
    ],
  },
  {
    id: "recuperacion",
    name: "Recuperación activa",
    description: "Carga baja para asimilar entrenamiento.",
    workouts: [
      {
        templateId: "cardio-recuperacion",
        cardioTargetType: "duration",
        cardioTargetValue: 30,
        notes: "Respiración nasal y pulsaciones controladas.",
      },
      { templateId: "fuerza-core-movilidad", notes: "Movilidad suave sin fatiga." },
    ],
  },
];

const strengthTemplates: Record<StrengthKey, StrengthTemplate> = {
  A: {
    title: "Torso · Empuje (Fuerza)",
    exercises: [
      { id: "press-banca", name: "Press banca", sets: "3 x 6-8", notes: "Base de fuerza, RPE 7-8", imageQuery: "press banca tecnica" },
      { id: "remo-barra", name: "Remo con barra", sets: "3 x 8-10", notes: "Espalda alta para silueta en V", imageQuery: "remo con barra tecnica" },
      { id: "press-militar-mancuerna", name: "Press militar mancuernas", sets: "3 x 8-10", notes: "Hombros, sin arquear lumbar", imageQuery: "press militar mancuernas tecnica" },
      { id: "jalon-pecho", name: "Jalon al pecho", sets: "3 x 10-12", notes: "Lleva codos abajo, dorsal ancho", imageQuery: "jalon al pecho polea tecnica" },
      { id: "superserie-brazos", name: "Superserie biceps/triceps", sets: "3 x 12", notes: "Encadena sin descanso", imageQuery: "superserie biceps triceps tecnica" },
    ],
  },
  B: {
    title: "Pierna · Cuadriceps",
    exercises: [
      { id: "sentadilla-prensa", name: "Sentadilla o prensa", sets: "4 x 8-10", notes: "Profundidad controlada", imageQuery: "sentadilla prensa tecnica" },
      { id: "peso-muerto-rumano", name: "Peso muerto rumano", sets: "3 x 10", notes: "Cadencia 3-1-1, femoral", imageQuery: "peso muerto rumano tecnica" },
      { id: "extension-cuadriceps", name: "Extensiones de cuadriceps", sets: "3 x 12-15", notes: "Aprieta arriba 1s", imageQuery: "extension de cuadriceps maquina tecnica" },
      { id: "gemelos-pie", name: "Gemelos de pie", sets: "4 x 15", notes: "Rango completo", imageQuery: "gemelos de pie maquina tecnica" },
      { id: "plancha", name: "Plancha", sets: "3 x 45-60s", notes: "Core firme, sin caer cadera", imageQuery: "plancha abdominal tecnica" },
    ],
  },
  C: {
    title: "Torso · Tiron (Hipertrofia)",
    exercises: [
      { id: "press-inclinado-mancuerna", name: "Press inclinado mancuernas", sets: "3 x 10-12", notes: "Pecho superior", imageQuery: "press inclinado mancuernas tecnica" },
      { id: "dominadas-supinas", name: "Dominadas o jalon supino", sets: "3 x 8-10", notes: "Recorrido completo, espalda", imageQuery: "dominadas supinas tecnica" },
      { id: "elevaciones-laterales", name: "Elevaciones laterales", sets: "4 x 12-15", notes: "Deltoides para hombros anchos", imageQuery: "elevaciones laterales mancuernas tecnica" },
      { id: "cruces-polea", name: "Cruces en polea", sets: "3 x 12", notes: "Aprieta pecho en el centro", imageQuery: "cruces en polea tecnica" },
      { id: "pajaros-hombro", name: "Pajaros / hombro posterior", sets: "3 x 15", notes: "Postura y detalle trasero", imageQuery: "pajaros hombro posterior tecnica" },
    ],
  },
  D: {
    title: "Pierna · Femoral/Gluteo",
    exercises: [
      { id: "hip-thrust", name: "Hip thrust", sets: "3 x 10-12", notes: "Subida explosiva, aprieta gluteo", imageQuery: "hip thrust tecnica" },
      { id: "zancadas-caminando", name: "Zancadas caminando", sets: "3 x 12 pasos/pierna", notes: "Tronco erguido", imageQuery: "zancadas caminando mancuernas tecnica" },
      { id: "curl-femoral", name: "Curl femoral", sets: "3 x 12", notes: "Control en la bajada", imageQuery: "curl femoral maquina tecnica" },
      { id: "gemelo-sentado", name: "Gemelo sentado", sets: "4 x 12", notes: "Soleo, pausa abajo", imageQuery: "gemelo sentado maquina tecnica" },
      { id: "elevacion-piernas-abdomen", name: "Elevacion de piernas (abdomen)", sets: "3 x al fallo", notes: "Sin balanceo", imageQuery: "elevacion de piernas abdomen tecnica" },
    ],
  },
};

const weekPlan: DayPlan[] = [
  {
    id: "lunes",
    day: "Lunes",
    focus: "Mixto",
    sessions: [
      { id: "fuerza-a", label: "Fuerza Torso Empuje (45-60 min)" },
      { id: "remate-a", label: "Remate post-pesas: bici 20-30 min ritmo moderado" },
    ],
    effort: "Fuerza + remate de cardio",
    strengthKey: "A",
  },
  {
    id: "martes",
    day: "Martes",
    focus: "Mixto",
    sessions: [
      { id: "fuerza-b", label: "Fuerza Pierna Cuadriceps (45-60 min)" },
      { id: "remate-b", label: "Remate post-pesas: bici 20-30 min ritmo moderado" },
    ],
    effort: "Fuerza + remate de cardio",
    strengthKey: "B",
  },
  {
    id: "miercoles",
    day: "Miercoles",
    focus: "Cardio",
    sessions: [{ id: "ruta-mier", label: "Ruta activa: bici 60-90 min (dia sin pesas)" }],
    effort: "Cardio de volumen, sin impacto",
  },
  {
    id: "jueves",
    day: "Jueves",
    focus: "Mixto",
    sessions: [
      { id: "fuerza-c", label: "Fuerza Torso Tiron (45-60 min)" },
      { id: "remate-c", label: "Remate post-pesas: bici 20-30 min ritmo moderado" },
    ],
    effort: "Fuerza + remate de cardio",
    strengthKey: "C",
  },
  {
    id: "viernes",
    day: "Viernes",
    focus: "Mixto",
    sessions: [
      { id: "fuerza-d", label: "Fuerza Pierna Femoral/Gluteo (45-60 min)" },
      { id: "remate-d", label: "Remate post-pesas: bici 20-30 min ritmo moderado" },
    ],
    effort: "Fuerza + remate de cardio",
    strengthKey: "D",
  },
  {
    id: "sabado",
    day: "Sabado",
    focus: "Cardio",
    sessions: [{ id: "ruta-sab", label: "Ruta activa: bici 60-90 min (dia sin pesas)" }],
    effort: "Cardio de volumen, sin impacto",
  },
  {
    id: "domingo",
    day: "Domingo",
    focus: "Descanso",
    sessions: [{ id: "descanso", label: "Descanso completo o paseo suave opcional 20-30 min" }],
    effort: "Muy bajo",
  },
];

function startOfWeek(date: Date): Date {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  const dayIndex = (next.getDay() + 6) % 7;
  next.setDate(next.getDate() - dayIndex);
  return next;
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}

function startOfMonth(date: Date): Date {
  const next = new Date(date.getFullYear(), date.getMonth(), 1);
  next.setHours(0, 0, 0, 0);
  return next;
}

function addMonths(date: Date, months: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + months, 1);
}

function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatWeekRange(start: Date): string {
  const end = addDays(start, 6);
  const text = new Intl.DateTimeFormat("es-ES", {
    day: "2-digit",
    month: "short",
  });
  return `${text.format(start)} - ${text.format(end)}`;
}

function formatMonthLabel(date: Date): string {
  return new Intl.DateTimeFormat("es-ES", {
    month: "long",
    year: "numeric",
  }).format(date);
}

function formatDayDate(date: Date): string {
  return new Intl.DateTimeFormat("es-ES", {
    day: "2-digit",
    month: "2-digit",
  }).format(date);
}

function isToday(date: Date): boolean {
  return toDateKey(date) === toDateKey(new Date());
}

function focusClass(focus: DayPlan["focus"]) {
  if (focus === "Fuerza") {
    return styles.focusStrength;
  }
  if (focus === "Cardio") {
    return styles.focusCardio;
  }
  if (focus === "Mixto") {
    return styles.focusMixed;
  }
  return styles.focusRest;
}

function toGoogleImageSearch(query: string): string {
  return `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(query)}`;
}

function getExercisePreviewAsset(exerciseId: string): { src: string; alt: string } {
  if (
    exerciseId.includes("press") ||
    exerciseId.includes("fondos") ||
    exerciseId.includes("flexiones")
  ) {
    return {
      src: "/exercise-previews/push.svg",
      alt: "Guía visual de ejercicio de empuje",
    };
  }
  if (exerciseId.includes("dominadas") || exerciseId.includes("remo")) {
    return {
      src: "/exercise-previews/pull.svg",
      alt: "Guía visual de ejercicio de tracción",
    };
  }
  if (exerciseId.includes("sentadilla") || exerciseId.includes("zancada") || exerciseId.includes("step")) {
    return {
      src: "/exercise-previews/legs.svg",
      alt: "Guía visual de ejercicio de piernas",
    };
  }
  if (exerciseId.includes("peso-muerto") || exerciseId.includes("hip-thrust") || exerciseId.includes("swing")) {
    return {
      src: "/exercise-previews/hinge.svg",
      alt: "Guía visual de patrón bisagra de cadera",
    };
  }
  if (exerciseId.includes("plancha") || exerciseId.includes("ab") || exerciseId.includes("core")) {
    return {
      src: "/exercise-previews/core.svg",
      alt: "Guía visual de ejercicio de core",
    };
  }
  return {
    src: "/exercise-previews/general.svg",
    alt: "Guía visual de técnica de ejercicio",
  };
}

function buildSessionKey(dateKey: string, sessionId: string): string {
  return `session:${dateKey}:${sessionId}`;
}

function buildExerciseKey(dateKey: string, exerciseId: string): string {
  return `exercise:${dateKey}:${exerciseId}`;
}

function buildCustomWorkoutKey(dateKey: string, workoutId: string): string {
  return `custom:${dateKey}:${workoutId}`;
}

function buildStrengthLogKey(dateKey: string, exerciseId: string): string {
  return `${dateKey}:${exerciseId}`;
}

function getPlanForDate(date: Date): DayPlan {
  const idx = (date.getDay() + 6) % 7;
  return weekPlan[idx];
}

function completionForDate(
  checks: Record<string, boolean>,
  date: Date,
  assignmentsByDate: AssignmentsByDate,
  removedDefaultsByDate: RemovedDefaultsByDate,
): { done: number; total: number } {
  const plan = getPlanForDate(date);
  const dateKey = toDateKey(date);
  const removed = removedDefaultsByDate[dateKey];
  const removedSessionIds = new Set(removed?.sessions ?? []);
  const removedExerciseIds = new Set(removed?.exercises ?? []);
  let total = plan.sessions.length;
  let done = 0;

  for (const session of plan.sessions) {
    if (removedSessionIds.has(session.id)) {
      total -= 1;
      continue;
    }
    if (checks[buildSessionKey(dateKey, session.id)]) {
      done += 1;
    }
  }

  const strength = plan.strengthKey ? strengthTemplates[plan.strengthKey] : null;
  if (strength) {
    total += strength.exercises.length;
    for (const exercise of strength.exercises) {
      if (removedExerciseIds.has(exercise.id)) {
        total -= 1;
        continue;
      }
      if (checks[buildExerciseKey(dateKey, exercise.id)]) {
        done += 1;
      }
    }
  }

  const custom = assignmentsByDate[dateKey] ?? [];
  total += custom.length;
  for (const workout of custom) {
    if (checks[buildCustomWorkoutKey(dateKey, workout.id)]) {
      done += 1;
    }
  }

  return { done, total };
}

type DayDetailProps = {
  plan: DayPlan;
  date: Date;
  checks: Record<string, boolean>;
  assignedWorkouts: AssignedWorkout[];
  removedSessionIds: Set<string>;
  removedExerciseIds: Set<string>;
  strengthLogs: StrengthLogsByKey;
  onToggle: (key: string) => void;
  onRemoveSession: (dateKey: string, sessionId: string) => void;
  onRemoveExercise: (dateKey: string, exerciseId: string) => void;
  onUpdateStrengthLog: (dateKey: string, exerciseId: string, patch: Partial<StrengthLog>) => void;
};

function DayDetail({
  plan,
  date,
  checks,
  assignedWorkouts,
  removedSessionIds,
  removedExerciseIds,
  strengthLogs,
  onToggle,
  onRemoveSession,
  onRemoveExercise,
  onUpdateStrengthLog,
}: DayDetailProps) {
  const dateKey = toDateKey(date);
  const previousWeekKey = toDateKey(addDays(date, -7));
  const strength = plan.strengthKey ? strengthTemplates[plan.strengthKey] : null;
  const visibleSessions = plan.sessions.filter((session) => !removedSessionIds.has(session.id));
  const visibleExercises = (strength?.exercises ?? []).filter(
    (exercise) => !removedExerciseIds.has(exercise.id),
  );

  return (
    <section className={styles.dayCard}>
      <div className={styles.dayHead}>
        <span className={`${styles.focusTag} ${focusClass(plan.focus)}`}>{plan.focus}</span>
        {isToday(date) ? <small className={styles.todayPill}>Hoy</small> : null}
      </div>
      <p className={styles.dateLine}>
        {plan.day} · {formatDayDate(date)}
      </p>

      <div className={styles.daySessions}>
        {visibleSessions.length === 0 ? (
          <p className={styles.assignedEmptyInline}>Sin actividades base visibles.</p>
        ) : null}
        {visibleSessions.map((session) => {
          const key = buildSessionKey(dateKey, session.id);
          const done = Boolean(checks[key]);

          return (
            <div key={session.id} className={styles.checkRowWithAction}>
              <label className={styles.checkRow}>
                <input
                  type="checkbox"
                  checked={done}
                  onChange={() => {
                    onToggle(key);
                  }}
                />
                <span className={done ? styles.doneText : ""}>{session.label}</span>
              </label>
              <button
                type="button"
                className={styles.inlineRemoveButton}
                onClick={() => {
                  onRemoveSession(dateKey, session.id);
                }}
              >
                Quitar
              </button>
            </div>
          );
        })}
      </div>

      {strength ? (
        <div className={styles.exerciseArea}>
          <p className={styles.exerciseTitle}>{strength.title}</p>
          <div className={styles.exerciseList}>
            {visibleExercises.length === 0 ? (
              <p className={styles.assignedEmptyInline}>Sin ejercicios base visibles.</p>
            ) : null}
            {visibleExercises.map((exercise) => {
              const key = buildExerciseKey(dateKey, exercise.id);
              const done = Boolean(checks[key]);

              return (
                <div key={exercise.id} className={styles.exerciseItem}>
                  <div className={styles.checkRowWithAction}>
                    <label className={styles.checkRow}>
                      <input
                        type="checkbox"
                        checked={done}
                        onChange={() => {
                          onToggle(key);
                        }}
                      />
                      <span className={done ? styles.doneText : ""}>{exercise.name}</span>
                    </label>
                    <button
                      type="button"
                      className={styles.inlineRemoveButton}
                      onClick={() => {
                        onRemoveExercise(dateKey, exercise.id);
                      }}
                    >
                      Quitar
                    </button>
                  </div>
                  <span className={styles.exerciseSets}>{exercise.sets}</span>
                  <small>{exercise.notes}</small>
                  {(() => {
                    const logKey = buildStrengthLogKey(dateKey, exercise.id);
                    const log = strengthLogs[logKey];
                    const prevLog = strengthLogs[buildStrengthLogKey(previousWeekKey, exercise.id)];
                    const hasPrev =
                      prevLog && (prevLog.weightKg !== null || prevLog.reps !== null);
                    return (
                      <div className={styles.overloadBox}>
                        <span className={styles.overloadPrev}>
                          {hasPrev
                            ? `Semana pasada: ${prevLog.weightKg ?? "—"} kg × ${prevLog.reps ?? "—"} reps · ¡supéralo!`
                            : "Semana pasada: sin registro"}
                        </span>
                        <div className={styles.overloadInputs}>
                          <input
                            type="number"
                            inputMode="decimal"
                            step="0.5"
                            min={0}
                            placeholder="kg"
                            className={styles.overloadInput}
                            value={log?.weightKg ?? ""}
                            onChange={(event) => {
                              const raw = event.target.value;
                              const value = raw === "" ? null : Number(raw);
                              onUpdateStrengthLog(dateKey, exercise.id, {
                                weightKg: value !== null && Number.isFinite(value) ? value : null,
                              });
                            }}
                          />
                          <span className={styles.overloadTimes}>×</span>
                          <input
                            type="number"
                            inputMode="numeric"
                            min={0}
                            placeholder="reps"
                            className={styles.overloadInput}
                            value={log?.reps ?? ""}
                            onChange={(event) => {
                              const raw = event.target.value;
                              const value = raw === "" ? null : Number(raw);
                              onUpdateStrengthLog(dateKey, exercise.id, {
                                reps: value !== null && Number.isFinite(value) ? value : null,
                              });
                            }}
                          />
                        </div>
                      </div>
                    );
                  })()}
                  <div className={styles.imagePreviewWrap}>
                    <a
                      href={toGoogleImageSearch(exercise.imageQuery)}
                      target="_blank"
                      rel="noreferrer"
                      className={styles.imageLink}
                    >
                      Ver técnica
                    </a>
                    <div className={styles.imagePreviewPopup}>
                      <Image
                        src={getExercisePreviewAsset(exercise.id).src}
                        alt={getExercisePreviewAsset(exercise.id).alt}
                        width={220}
                        height={124}
                        className={styles.imagePreviewImage}
                      />
                      <p>{exercise.name}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {assignedWorkouts.length > 0 ? (
        <div className={styles.customWorkoutArea}>
          <p className={styles.exerciseTitle}>Entrenos añadidos</p>
          <div className={styles.customWorkoutList}>
            {assignedWorkouts.map((workout) => {
              const key = buildCustomWorkoutKey(dateKey, workout.id);
              const done = Boolean(checks[key]);
              return (
                <label key={workout.id} className={styles.checkRow}>
                  <input
                    type="checkbox"
                    checked={done}
                    onChange={() => {
                      onToggle(key);
                    }}
                  />
                  <span className={done ? styles.doneText : ""}>
                    {workout.kind === "strength" ? "Fuerza" : "Cardio"} · {workout.name}
                    {workout.kind === "cardio" && workout.cardioTargetValue
                      ? ` (${workout.cardioTargetType === "duration" ? `${workout.cardioTargetValue} min` : `${workout.cardioTargetValue} km`})`
                      : ""}
                  </span>
                </label>
              );
            })}
          </div>
        </div>
      ) : null}

      <small className={styles.effort}>{plan.effort}</small>
    </section>
  );
}

export function TrainingPlanPanel() {
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  const [assignmentsByDate, setAssignmentsByDate] = useState<AssignmentsByDate>({});
  const [removedDefaultsByDate, setRemovedDefaultsByDate] = useState<RemovedDefaultsByDate>({});
  const [strengthLogs, setStrengthLogs] = useState<StrengthLogsByKey>({});
  const [loaded, setLoaded] = useState(false);
  const [mode, setMode] = useState<CalendarMode>("week");
  const [weekStart, setWeekStart] = useState<Date>(() => startOfWeek(new Date()));
  const [monthCursor, setMonthCursor] = useState<Date>(() => startOfMonth(new Date()));
  const [selectedDateKey, setSelectedDateKey] = useState<string>(() => toDateKey(new Date()));
  const [catalogFilter, setCatalogFilter] = useState<CatalogFilter>("all");
  const [assignedViewFilter, setAssignedViewFilter] = useState<AssignedViewFilter>("pending");
  const [catalogQuery, setCatalogQuery] = useState("");
  const [expandedWorkouts, setExpandedWorkouts] = useState<Record<string, boolean>>({});
  const deferredCatalogQuery = useDeferredValue(catalogQuery);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        setChecks(JSON.parse(raw) as Record<string, boolean>);
      }
      const assignmentsRaw = window.localStorage.getItem(ASSIGNMENTS_STORAGE_KEY);
      if (assignmentsRaw) {
        setAssignmentsByDate(JSON.parse(assignmentsRaw) as AssignmentsByDate);
      }
      const removedDefaultsRaw = window.localStorage.getItem(REMOVED_DEFAULTS_STORAGE_KEY);
      if (removedDefaultsRaw) {
        setRemovedDefaultsByDate(JSON.parse(removedDefaultsRaw) as RemovedDefaultsByDate);
      }
      const strengthLogsRaw = window.localStorage.getItem(STRENGTH_LOGS_STORAGE_KEY);
      if (strengthLogsRaw) {
        setStrengthLogs(JSON.parse(strengthLogsRaw) as StrengthLogsByKey);
      }
    } catch {
      setChecks({});
      setAssignmentsByDate({});
      setRemovedDefaultsByDate({});
      setStrengthLogs({});
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!loaded) {
      return;
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(checks));
  }, [checks, loaded]);

  useEffect(() => {
    if (!loaded) {
      return;
    }
    window.localStorage.setItem(ASSIGNMENTS_STORAGE_KEY, JSON.stringify(assignmentsByDate));
  }, [assignmentsByDate, loaded]);

  useEffect(() => {
    if (!loaded) {
      return;
    }
    window.localStorage.setItem(
      REMOVED_DEFAULTS_STORAGE_KEY,
      JSON.stringify(removedDefaultsByDate),
    );
  }, [removedDefaultsByDate, loaded]);

  useEffect(() => {
    if (!loaded) {
      return;
    }
    window.localStorage.setItem(STRENGTH_LOGS_STORAGE_KEY, JSON.stringify(strengthLogs));
  }, [strengthLogs, loaded]);

  useEffect(() => {
    setExpandedWorkouts({});
  }, [selectedDateKey]);

  useEffect(() => {
    setAssignedViewFilter("pending");
  }, [selectedDateKey]);

  useEffect(() => {
    function syncAssignmentsFromStorage() {
      try {
        const assignmentsRaw = window.localStorage.getItem(ASSIGNMENTS_STORAGE_KEY);
        if (assignmentsRaw) {
          setAssignmentsByDate(JSON.parse(assignmentsRaw) as AssignmentsByDate);
        }
      } catch {
        // ignore parse errors from external writes
      }
    }

    window.addEventListener("trainvic-plan-assignments-updated", syncAssignmentsFromStorage);
    return () => {
      window.removeEventListener("trainvic-plan-assignments-updated", syncAssignmentsFromStorage);
    };
  }, []);

  function toggleCheck(key: string) {
    setChecks((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  }

  function updateStrengthLog(dateKey: string, exerciseId: string, patch: Partial<StrengthLog>) {
    setStrengthLogs((prev) => {
      const key = buildStrengthLogKey(dateKey, exerciseId);
      const current = prev[key] ?? { weightKg: null, reps: null, updatedAt: "" };
      const next: StrengthLog = {
        ...current,
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      // Si queda vacio, no ensuciamos el almacenamiento.
      if (next.weightKg === null && next.reps === null) {
        if (!(key in prev)) {
          return prev;
        }
        const copy = { ...prev };
        delete copy[key];
        return copy;
      }
      return { ...prev, [key]: next };
    });
  }

  function buildAssignedWorkout(
    template: WorkoutTemplate,
    overrides?: {
      cardioTargetType?: CardioTargetType;
      cardioTargetValue?: number;
      notes?: string;
    },
  ): AssignedWorkout {
    return {
      id: globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`,
      templateId: template.id,
      name: template.name,
      kind: template.kind,
      cardioTargetType: overrides?.cardioTargetType ?? "duration",
      cardioTargetValue:
        template.kind === "cardio"
          ? (overrides?.cardioTargetValue ??
            (overrides?.cardioTargetType === "distance"
              ? (template.defaultKm ?? 10)
              : (template.defaultMinutes ?? 45)))
          : null,
      notes: overrides?.notes ?? "",
    };
  }

  function addWorkoutToDay(dateKey: string, template: WorkoutTemplate) {
    const nextWorkout = buildAssignedWorkout(template);

    setAssignmentsByDate((prev) => ({
      ...prev,
      [dateKey]: [...(prev[dateKey] ?? []), nextWorkout],
    }));
  }

  function duplicatePreviousDay(dateKey: string) {
    const previousDateKey = toDateKey(addDays(new Date(`${dateKey}T00:00:00`), -1));
    const previous = assignmentsByDate[previousDateKey] ?? [];

    if (previous.length === 0) {
      return;
    }

    const duplicated = previous.map((item) =>
      buildAssignedWorkout(
        workoutCatalog.find((template) => template.id === item.templateId) ?? {
          id: item.templateId,
          name: item.name,
          kind: item.kind,
          icon: "🧩",
          description: "",
          exercisePreview: [],
        },
        {
          cardioTargetType: item.cardioTargetType,
          cardioTargetValue: item.cardioTargetValue ?? undefined,
          notes: item.notes,
        },
      ),
    );

    setAssignmentsByDate((prev) => ({
      ...prev,
      [dateKey]: [...(prev[dateKey] ?? []), ...duplicated],
    }));
  }

  function clearSelectedDay(dateKey: string) {
    setAssignmentsByDate((prev) => ({
      ...prev,
      [dateKey]: [],
    }));
  }

  function removeDefaultSessionFromDate(dateKey: string, sessionId: string) {
    setRemovedDefaultsByDate((prev) => {
      const current = prev[dateKey] ?? { sessions: [], exercises: [] };
      if (current.sessions.includes(sessionId)) {
        return prev;
      }
      return {
        ...prev,
        [dateKey]: {
          ...current,
          sessions: [...current.sessions, sessionId],
        },
      };
    });

    setChecks((prev) => {
      const key = buildSessionKey(dateKey, sessionId);
      if (!(key in prev)) {
        return prev;
      }
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }

  function removeDefaultExerciseFromDate(dateKey: string, exerciseId: string) {
    setRemovedDefaultsByDate((prev) => {
      const current = prev[dateKey] ?? { sessions: [], exercises: [] };
      if (current.exercises.includes(exerciseId)) {
        return prev;
      }
      return {
        ...prev,
        [dateKey]: {
          ...current,
          exercises: [...current.exercises, exerciseId],
        },
      };
    });

    setChecks((prev) => {
      const key = buildExerciseKey(dateKey, exerciseId);
      if (!(key in prev)) {
        return prev;
      }
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }

  function restoreDefaultDay(dateKey: string) {
    setRemovedDefaultsByDate((prev) => {
      if (!(dateKey in prev)) {
        return prev;
      }
      const next = { ...prev };
      delete next[dateKey];
      return next;
    });
  }

  function applyPresetToDay(dateKey: string, presetId: string) {
    const preset = dayPresets.find((item) => item.id === presetId);
    if (!preset) {
      return;
    }

    const mapped = preset.workouts
      .map((entry) => {
        const template = workoutCatalog.find((item) => item.id === entry.templateId);
        if (!template) {
          return null;
        }
        return buildAssignedWorkout(template, {
          cardioTargetType: entry.cardioTargetType,
          cardioTargetValue: entry.cardioTargetValue,
          notes: entry.notes,
        });
      })
      .filter((item): item is AssignedWorkout => item !== null);

    setAssignmentsByDate((prev) => ({
      ...prev,
      [dateKey]: [...(prev[dateKey] ?? []), ...mapped],
    }));
  }

  function removeWorkoutFromDay(dateKey: string, workoutId: string) {
    setAssignmentsByDate((prev) => ({
      ...prev,
      [dateKey]: (prev[dateKey] ?? []).filter((item) => item.id !== workoutId),
    }));
  }

  function updateWorkout(dateKey: string, workoutId: string, patch: Partial<AssignedWorkout>) {
    setAssignmentsByDate((prev) => ({
      ...prev,
      [dateKey]: (prev[dateKey] ?? []).map((item) =>
        item.id === workoutId ? { ...item, ...patch } : item,
      ),
    }));
  }

  function summarizeWorkout(workout: AssignedWorkout): string {
    const target =
      workout.kind === "cardio" && workout.cardioTargetValue
        ? workout.cardioTargetType === "duration"
          ? `${workout.cardioTargetValue} min`
          : `${workout.cardioTargetValue} km`
        : null;
    const notes = workout.notes.trim();
    if (target && notes.length > 0) {
      return `${target} · ${notes.slice(0, 84)}${notes.length > 84 ? "..." : ""}`;
    }
    if (target) {
      return target;
    }
    if (notes.length > 0) {
      return `${notes.slice(0, 96)}${notes.length > 96 ? "..." : ""}`;
    }
    return "Sin notas";
  }

  const weekDays = useMemo(
    () =>
      weekPlan.map((plan, index) => ({
        plan,
        date: addDays(weekStart, index),
      })),
    [weekStart],
  );

  const monthGrid = useMemo(() => {
    const first = startOfMonth(monthCursor);
    const firstGrid = startOfWeek(first);
    return Array.from({ length: 42 }).map((_, index) => {
      const date = addDays(firstGrid, index);
      return {
        date,
        inMonth: date.getMonth() === monthCursor.getMonth(),
        plan: getPlanForDate(date),
      };
    });
  }, [monthCursor]);

  const selectedDate = useMemo(() => {
    const [y, m, d] = selectedDateKey.split("-").map(Number);
    return new Date(y, (m ?? 1) - 1, d ?? 1);
  }, [selectedDateKey]);

  const selectedPlan = getPlanForDate(selectedDate);
  const selectedDateLabel = new Intl.DateTimeFormat("es-ES", {
    weekday: "long",
    day: "2-digit",
    month: "short",
  }).format(selectedDate);
  const selectedAssignments = useMemo(
    () => assignmentsByDate[selectedDateKey] ?? [],
    [assignmentsByDate, selectedDateKey],
  );
  const selectedRemovedSessionIds = useMemo(
    () => new Set(removedDefaultsByDate[selectedDateKey]?.sessions ?? []),
    [removedDefaultsByDate, selectedDateKey],
  );
  const selectedRemovedExerciseIds = useMemo(
    () => new Set(removedDefaultsByDate[selectedDateKey]?.exercises ?? []),
    [removedDefaultsByDate, selectedDateKey],
  );
  const selectedAssignmentsVisible = useMemo(() => {
    return selectedAssignments.filter((workout) => {
      if (assignedViewFilter === "all") {
        return true;
      }
      if (assignedViewFilter === "strength" || assignedViewFilter === "cardio") {
        return workout.kind === assignedViewFilter;
      }
      const done = Boolean(checks[buildCustomWorkoutKey(selectedDateKey, workout.id)]);
      return assignedViewFilter === "done" ? done : !done;
    });
  }, [assignedViewFilter, checks, selectedAssignments, selectedDateKey]);
  const assignedCounters = useMemo(() => {
    const all = selectedAssignments.length;
    const strength = selectedAssignments.filter((item) => item.kind === "strength").length;
    const cardio = selectedAssignments.filter((item) => item.kind === "cardio").length;
    const done = selectedAssignments.filter((item) =>
      Boolean(checks[buildCustomWorkoutKey(selectedDateKey, item.id)])
    ).length;
    const pending = Math.max(all - done, 0);
    return { all, strength, cardio, pending, done };
  }, [checks, selectedAssignments, selectedDateKey]);
  const selectedWeekStart = startOfWeek(selectedDate);
  const selectedWeekDays = Array.from({ length: 7 }).map((_, index) =>
    addDays(selectedWeekStart, index),
  );

  const weekSummary = selectedWeekDays.reduce(
    (summary, date) => {
      const dateKey = toDateKey(date);
      const completion = completionForDate(
        checks,
        date,
        assignmentsByDate,
        removedDefaultsByDate,
      );
      const dayAssignments = assignmentsByDate[dateKey] ?? [];

      summary.done += completion.done;
      summary.total += completion.total;
      summary.sessions += dayAssignments.length;

      for (const workout of dayAssignments) {
        if (workout.kind !== "cardio" || !workout.cardioTargetValue) {
          continue;
        }
        if (workout.cardioTargetType === "duration") {
          summary.cardioMinutes += workout.cardioTargetValue;
        } else {
          summary.cardioKm += workout.cardioTargetValue;
        }
      }
      return summary;
    },
    { done: 0, total: 0, sessions: 0, cardioMinutes: 0, cardioKm: 0 },
  );
  const adherencePercent =
    weekSummary.total > 0 ? Math.round((weekSummary.done / weekSummary.total) * 100) : 0;

  const normalizedCatalogQuery = deferredCatalogQuery.trim().toLowerCase();
  const filteredCatalog = workoutCatalog.filter((item) => {
    if (catalogFilter !== "all" && item.kind !== catalogFilter) {
      return false;
    }
    if (!normalizedCatalogQuery) {
      return true;
    }
    return (
      item.name.toLowerCase().includes(normalizedCatalogQuery) ||
      item.description.toLowerCase().includes(normalizedCatalogQuery)
    );
  });
  const visibleStrengthCatalog = filteredCatalog.filter((item) => item.kind === "strength");
  const visibleCardioCatalog = filteredCatalog.filter((item) => item.kind === "cardio");

  return (
    <section className={styles.panel}>
      <div className={styles.header}>
        <div>
          <p className={styles.eyebrow}>Plan de Entreno</p>
          <h2>Calendario real: semanal y mensual</h2>
        </div>
        <p className={styles.copy}>
          Puedes alternar entre semana y mes. Todo lo que marques con check se guarda por fecha.
        </p>
      </div>

      <div className={styles.modeSwitch}>
        <button
          type="button"
          className={mode === "week" ? styles.modeActive : styles.modeButton}
          onClick={() => {
            setMode("week");
          }}
        >
          Semana
        </button>
        <button
          type="button"
          className={mode === "month" ? styles.modeActive : styles.modeButton}
          onClick={() => {
            setMode("month");
          }}
        >
          Mes
        </button>
      </div>

      <section className={styles.premiumStats}>
        <article className={styles.premiumStatCard}>
          <span>Adherencia semanal</span>
          <strong>{adherencePercent}%</strong>
          <p>
            {weekSummary.done}/{weekSummary.total} checks completados
          </p>
        </article>
        <article className={styles.premiumStatCard}>
          <span>Cardio planificado</span>
          <strong>{weekSummary.cardioMinutes} min</strong>
          <p>{weekSummary.cardioKm.toFixed(1)} km objetivos en la semana</p>
        </article>
        <article className={styles.premiumStatCard}>
          <span>Sesiones personalizadas</span>
          <strong>{weekSummary.sessions}</strong>
          <p>Entrenos añadidos manualmente esta semana</p>
        </article>
      </section>

      <section className={styles.presetRow}>
        <p className={styles.presetLabel}>Presets premium para {selectedDateLabel}:</p>
        <div className={styles.presetChips}>
          {dayPresets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className={styles.presetChip}
              title={preset.description}
              onClick={() => {
                applyPresetToDay(selectedDateKey, preset.id);
              }}
            >
              {preset.name}
            </button>
          ))}
        </div>
      </section>

      {mode === "week" ? (
        <article className={styles.block}>
          <div className={styles.calendarTop}>
            <h3>Semana ({formatWeekRange(weekStart)})</h3>
            <div className={styles.calendarActions}>
              <button
                type="button"
                className={styles.ghostButton}
                onClick={() => {
                  setWeekStart((prev) => addDays(prev, -7));
                }}
              >
                Semana anterior
              </button>
              <button
                type="button"
                className={styles.ghostButton}
                onClick={() => {
                  setWeekStart(startOfWeek(new Date()));
                }}
              >
                Hoy
              </button>
              <button
                type="button"
                className={styles.ghostButton}
                onClick={() => {
                  setWeekStart((prev) => addDays(prev, 7));
                }}
              >
                Semana siguiente
              </button>
            </div>
          </div>

          <div className={styles.calendarScroll}>
            <div className={styles.weekHeader}>
              {weekDays.map(({ plan, date }) => (
                <button
                  key={`head-${plan.id}`}
                  type="button"
                  className={`${styles.weekHeaderItem} ${toDateKey(date) === selectedDateKey ? styles.weekHeaderItemSelected : ""}`}
                  onClick={() => {
                    setSelectedDateKey(toDateKey(date));
                  }}
                >
                  <strong>{plan.day}</strong>
                  <span>{formatDayDate(date)}</span>
                </button>
              ))}
            </div>

            <div className={styles.calendarGrid}>
              {weekDays.map(({ plan, date }) => (
                <DayDetail
                  key={`${plan.id}-${toDateKey(date)}`}
                  plan={plan}
                  date={date}
                  checks={checks}
                  assignedWorkouts={assignmentsByDate[toDateKey(date)] ?? []}
                  removedSessionIds={new Set(
                    removedDefaultsByDate[toDateKey(date)]?.sessions ?? [],
                  )}
                  removedExerciseIds={new Set(
                    removedDefaultsByDate[toDateKey(date)]?.exercises ?? [],
                  )}
                  strengthLogs={strengthLogs}
                  onToggle={toggleCheck}
                  onRemoveSession={removeDefaultSessionFromDate}
                  onRemoveExercise={removeDefaultExerciseFromDate}
                  onUpdateStrengthLog={updateStrengthLog}
                />
              ))}
            </div>
          </div>
        </article>
      ) : (
        <article className={styles.block}>
          <div className={styles.calendarTop}>
            <h3>{formatMonthLabel(monthCursor)}</h3>
            <div className={styles.calendarActions}>
              <button
                type="button"
                className={styles.ghostButton}
                onClick={() => {
                  setMonthCursor((prev) => addMonths(prev, -1));
                }}
              >
                Mes anterior
              </button>
              <button
                type="button"
                className={styles.ghostButton}
                onClick={() => {
                  const now = startOfMonth(new Date());
                  setMonthCursor(now);
                  setSelectedDateKey(toDateKey(new Date()));
                }}
              >
                Mes actual
              </button>
              <button
                type="button"
                className={styles.ghostButton}
                onClick={() => {
                  setMonthCursor((prev) => addMonths(prev, 1));
                }}
              >
                Mes siguiente
              </button>
            </div>
          </div>

          <div className={styles.monthHeader}>
            <span>Lun</span>
            <span>Mar</span>
            <span>Mie</span>
            <span>Jue</span>
            <span>Vie</span>
            <span>Sab</span>
            <span>Dom</span>
          </div>

          <div className={styles.monthGrid}>
            {monthGrid.map(({ date, inMonth, plan }) => {
              const key = toDateKey(date);
              const selected = key === selectedDateKey;
              const completion = completionForDate(
                checks,
                date,
                assignmentsByDate,
                removedDefaultsByDate,
              );
              const percent = completion.total > 0 ? Math.round((completion.done / completion.total) * 100) : 0;

              return (
                <button
                  key={key}
                  type="button"
                  className={`${styles.monthCell} ${inMonth ? "" : styles.outMonth} ${selected ? styles.selectedCell : ""}`}
                  onClick={() => {
                    setSelectedDateKey(key);
                  }}
                >
                  <div className={styles.monthCellTop}>
                    <strong>{date.getDate()}</strong>
                    {isToday(date) ? <small className={styles.todayPill}>Hoy</small> : null}
                  </div>
                  <span className={`${styles.focusMini} ${focusClass(plan.focus)}`}>{plan.focus}</span>
                  <small>{completion.done}/{completion.total} checks</small>
                  <div className={styles.progressTrack}>
                    <div className={styles.progressFill} style={{ width: `${Math.max(percent, 4)}%` }} />
                  </div>
                </button>
              );
            })}
          </div>

          <div className={styles.selectedDetail}>
            <h4>Detalle del dia seleccionado</h4>
            <DayDetail
              plan={selectedPlan}
              date={selectedDate}
              checks={checks}
              assignedWorkouts={selectedAssignments}
              removedSessionIds={selectedRemovedSessionIds}
              removedExerciseIds={selectedRemovedExerciseIds}
              strengthLogs={strengthLogs}
              onToggle={toggleCheck}
              onRemoveSession={removeDefaultSessionFromDate}
              onRemoveExercise={removeDefaultExerciseFromDate}
              onUpdateStrengthLog={updateStrengthLog}
            />
          </div>
        </article>
      )}

      <article className={styles.block}>
        <div className={styles.libraryHead}>
          <h3>Lista definida de entrenamientos</h3>
          <p>Añade o quita entrenos para {selectedDateLabel}.</p>
        </div>

        <div className={styles.catalogControls}>
          <div className={styles.catalogFilters}>
            <button
              type="button"
              className={catalogFilter === "all" ? styles.catalogFilterActive : styles.catalogFilter}
              onClick={() => {
                setCatalogFilter("all");
              }}
            >
              Todos
            </button>
            <button
              type="button"
              className={catalogFilter === "strength" ? styles.catalogFilterActive : styles.catalogFilter}
              onClick={() => {
                setCatalogFilter("strength");
              }}
            >
              Fuerza
            </button>
            <button
              type="button"
              className={catalogFilter === "cardio" ? styles.catalogFilterActive : styles.catalogFilter}
              onClick={() => {
                setCatalogFilter("cardio");
              }}
            >
              Cardio
            </button>
          </div>

          <input
            type="search"
            value={catalogQuery}
            onChange={(event) => {
              setCatalogQuery(event.target.value);
            }}
            placeholder="Buscar entrenamiento..."
            className={styles.catalogSearch}
          />
        </div>

        <div className={styles.libraryGrid}>
          <section className={styles.librarySection}>
            <h4>Fuerza</h4>
            <div className={styles.libraryList}>
              {visibleStrengthCatalog.length === 0 ? (
                <p className={styles.assignedEmpty}>Sin resultados en fuerza.</p>
              ) : null}
              {visibleStrengthCatalog.map((item) => (
                  <div key={item.id} className={styles.libraryItem}>
                    <div className={styles.libraryMain}>
                      <span className={styles.libraryIcon} aria-hidden="true">
                        {item.icon}
                      </span>
                      <div className={styles.libraryCopy}>
                      <strong>{item.name}</strong>
                      <small>{item.description}</small>
                        <div className={styles.exercisePills}>
                          {item.exercisePreview.map((exercise) => (
                            <span key={`${item.id}-${exercise}`} className={styles.exercisePill}>
                              {exercise}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      className={styles.addButton}
                      onClick={() => {
                        addWorkoutToDay(selectedDateKey, item);
                      }}
                    >
                      Añadir
                    </button>
                  </div>
                ))}
            </div>
          </section>

          <section className={styles.librarySection}>
            <h4>Cardio</h4>
            <div className={styles.libraryList}>
              {visibleCardioCatalog.length === 0 ? (
                <p className={styles.assignedEmpty}>Sin resultados en cardio.</p>
              ) : null}
              {visibleCardioCatalog.map((item) => (
                  <div key={item.id} className={styles.libraryItem}>
                    <div className={styles.libraryMain}>
                      <span className={styles.libraryIcon} aria-hidden="true">
                        {item.icon}
                      </span>
                      <div className={styles.libraryCopy}>
                      <strong>{item.name}</strong>
                      <small>{item.description}</small>
                        <div className={styles.exercisePills}>
                          {item.exercisePreview.map((exercise) => (
                            <span key={`${item.id}-${exercise}`} className={styles.exercisePill}>
                              {exercise}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      className={styles.addButton}
                      onClick={() => {
                        addWorkoutToDay(selectedDateKey, item);
                      }}
                    >
                      Añadir
                    </button>
                  </div>
                ))}
            </div>
          </section>
        </div>

        <section className={styles.assignedSection}>
          <div className={styles.assignedHeader}>
            <h4>Entrenos del día ({selectedDateLabel})</h4>
            <div className={styles.assignedActions}>
              <button
                type="button"
                className={styles.dayAction}
                onClick={() => {
                  duplicatePreviousDay(selectedDateKey);
                }}
              >
                Duplicar día anterior
              </button>
              <button
                type="button"
                className={styles.dayActionGhost}
                onClick={() => {
                  const expanded: Record<string, boolean> = {};
                  for (const workout of selectedAssignmentsVisible) {
                    expanded[workout.id] = true;
                  }
                  setExpandedWorkouts(expanded);
                }}
              >
                Expandir todo
              </button>
              <button
                type="button"
                className={styles.dayActionGhost}
                onClick={() => {
                  setExpandedWorkouts({});
                }}
              >
                Contraer todo
              </button>
              <button
                type="button"
                className={styles.dayActionGhost}
                onClick={() => {
                  restoreDefaultDay(selectedDateKey);
                }}
              >
                Restaurar base
              </button>
              <button
                type="button"
                className={styles.dayActionDanger}
                onClick={() => {
                  clearSelectedDay(selectedDateKey);
                }}
              >
                Limpiar día
              </button>
            </div>
          </div>
          <div className={styles.assignedTabs}>
            <button
              type="button"
              className={assignedViewFilter === "pending" ? styles.assignedTabActive : styles.assignedTab}
              onClick={() => setAssignedViewFilter("pending")}
            >
              Pendientes ({assignedCounters.pending})
            </button>
            <button
              type="button"
              className={assignedViewFilter === "done" ? styles.assignedTabActive : styles.assignedTab}
              onClick={() => setAssignedViewFilter("done")}
            >
              Hechos ({assignedCounters.done})
            </button>
            <button
              type="button"
              className={assignedViewFilter === "strength" ? styles.assignedTabActive : styles.assignedTab}
              onClick={() => setAssignedViewFilter("strength")}
            >
              Fuerza ({assignedCounters.strength})
            </button>
            <button
              type="button"
              className={assignedViewFilter === "cardio" ? styles.assignedTabActive : styles.assignedTab}
              onClick={() => setAssignedViewFilter("cardio")}
            >
              Cardio ({assignedCounters.cardio})
            </button>
            <button
              type="button"
              className={assignedViewFilter === "all" ? styles.assignedTabActive : styles.assignedTab}
              onClick={() => setAssignedViewFilter("all")}
            >
              Todos ({assignedCounters.all})
            </button>
          </div>
          {selectedAssignments.length === 0 ? (
            <p className={styles.assignedEmpty}>No hay entrenos añadidos para este día.</p>
          ) : selectedAssignmentsVisible.length === 0 ? (
            <p className={styles.assignedEmpty}>No hay entrenos en este filtro.</p>
          ) : (
            <div className={styles.assignedList}>
              {selectedAssignmentsVisible.map((workout) => {
                const isDone = Boolean(checks[buildCustomWorkoutKey(selectedDateKey, workout.id)]);
                const isExpanded = expandedWorkouts[workout.id] === true;

                return (
                <div
                  key={workout.id}
                  className={`${styles.assignedCard} ${isExpanded ? styles.assignedCardExpanded : styles.assignedCardCompact}`}
                >
                  <div className={styles.assignedTop}>
                    <div>
                      <span className={`${styles.assignedTag} ${workout.kind === "strength" ? styles.focusStrength : styles.focusCardio}`}>
                        {workout.kind === "strength" ? "Fuerza" : "Cardio"}
                      </span>
                      <strong>{workout.name}</strong>
                      <small className={styles.assignedSummary}>{summarizeWorkout(workout)}</small>
                    </div>
                    <div className={styles.assignedTopActions}>
                      <label className={styles.checkRowCompact}>
                        <input
                          type="checkbox"
                          checked={isDone}
                          onChange={() => {
                            toggleCheck(buildCustomWorkoutKey(selectedDateKey, workout.id));
                          }}
                        />
                        <span>{isDone ? "Hecho" : "Pendiente"}</span>
                      </label>
                      <button
                        type="button"
                        className={styles.collapseButton}
                        onClick={() => {
                          setExpandedWorkouts((prev) => ({
                            ...prev,
                            [workout.id]: !prev[workout.id],
                          }));
                        }}
                      >
                        {isExpanded ? "Ocultar" : "Editar"}
                      </button>
                      <button
                        type="button"
                        className={styles.removeButton}
                        onClick={() => {
                          removeWorkoutFromDay(selectedDateKey, workout.id);
                        }}
                      >
                        Quitar
                      </button>
                    </div>
                  </div>

                  {isExpanded && workout.kind === "cardio" ? (
                    <div className={styles.cardioEditor}>
                      <select
                        value={workout.cardioTargetType}
                        onChange={(event) => {
                          const nextType = event.target.value as CardioTargetType;
                          updateWorkout(selectedDateKey, workout.id, { cardioTargetType: nextType });
                        }}
                        className={styles.editorInput}
                      >
                        <option value="duration">Objetivo en minutos</option>
                        <option value="distance">Objetivo en km</option>
                      </select>
                      <input
                        type="number"
                        min={1}
                        step={1}
                        value={workout.cardioTargetValue ?? ""}
                        onChange={(event) => {
                          const value = Number(event.target.value);
                          updateWorkout(selectedDateKey, workout.id, {
                            cardioTargetValue: Number.isFinite(value) && value > 0 ? value : null,
                          });
                        }}
                        placeholder={workout.cardioTargetType === "duration" ? "Minutos" : "Km"}
                        className={styles.editorInput}
                      />
                    </div>
                  ) : null}

                  {isExpanded ? (
                    <textarea
                      value={workout.notes}
                      onChange={(event) => {
                        updateWorkout(selectedDateKey, workout.id, { notes: event.target.value });
                      }}
                      placeholder="Notas del entreno (objetivo, sensaciones, material, etc.)"
                      rows={3}
                      className={styles.notesInput}
                    />
                  ) : null}

                </div>
              )})}
            </div>
          )}
        </section>
      </article>

      <article className={styles.block}>
        <h3>Reglas de progresion</h3>
        <ul className={styles.rules}>
          <li>Apunta tu serie tope (kg × reps) en cada ejercicio: la app te muestra la semana pasada para superarla.</li>
          <li>Sube 1-2 kg cuando completes el rango alto con buena tecnica.</li>
          <li>Manten 1-3 repeticiones en reserva (RIR) en la mayoria de series.</li>
          <li>El remate de bici tras pesas va moderado y sin impacto para sumar gasto sin arrastrar fatiga.</li>
          <li>Cada 4 semanas, haz una semana de descarga al 70% del volumen.</li>
        </ul>
      </article>
    </section>
  );
}
