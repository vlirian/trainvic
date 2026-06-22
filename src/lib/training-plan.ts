// Fuente unica del plan de entreno (rutina Torso/Pierna 4 dias + cardio bici).
// La usan tanto el panel de Plan como la tarjeta "Entreno del Dia" del Resumen,
// para que nunca se desincronicen.

// Arquetipo de movimiento para el icono animado del ejercicio.
export type MovementPattern =
  | "press"
  | "overheadPress"
  | "row"
  | "pulldown"
  | "curl"
  | "squat"
  | "hinge"
  | "hipThrust"
  | "legExtension"
  | "calfRaise"
  | "lateralRaise"
  | "core";

// Grupos musculares que se resaltan en el mapa corporal.
export type MuscleGroup =
  | "chest"
  | "shoulders"
  | "back"
  | "biceps"
  | "triceps"
  | "abs"
  | "quads"
  | "hamstrings"
  | "glutes"
  | "calves";

export type Exercise = {
  id: string;
  name: string;
  sets: string;
  notes: string;
  imageQuery: string;
  pattern: MovementPattern;
  muscles: MuscleGroup[];
};

export type Session = {
  id: string;
  label: string;
};

export type StrengthKey = "A" | "B" | "C" | "D";

export type DayFocus = "Fuerza" | "Cardio" | "Mixto" | "Descanso";

export type DayPlan = {
  id: string;
  day: string;
  focus: DayFocus;
  sessions: Session[];
  effort: string;
  strengthKey?: StrengthKey;
};

export type StrengthTemplate = {
  title: string;
  exercises: Exercise[];
};

export const strengthTemplates: Record<StrengthKey, StrengthTemplate> = {
  A: {
    title: "Torso · Empuje (Fuerza)",
    exercises: [
      { id: "press-banca", name: "Press banca", sets: "3 x 6-8", notes: "Base de fuerza, RPE 7-8", imageQuery: "press banca tecnica", pattern: "press", muscles: ["chest", "shoulders", "triceps"] },
      { id: "remo-barra", name: "Remo con barra", sets: "3 x 8-10", notes: "Espalda alta para silueta en V", imageQuery: "remo con barra tecnica", pattern: "row", muscles: ["back", "biceps", "shoulders"] },
      { id: "press-militar-mancuerna", name: "Press militar mancuernas", sets: "3 x 8-10", notes: "Hombros, sin arquear lumbar", imageQuery: "press militar mancuernas tecnica", pattern: "overheadPress", muscles: ["shoulders", "triceps"] },
      { id: "jalon-pecho", name: "Jalon al pecho", sets: "3 x 10-12", notes: "Lleva codos abajo, dorsal ancho", imageQuery: "jalon al pecho polea tecnica", pattern: "pulldown", muscles: ["back", "biceps"] },
      { id: "superserie-brazos", name: "Superserie biceps/triceps", sets: "3 x 12", notes: "Encadena sin descanso", imageQuery: "superserie biceps triceps tecnica", pattern: "curl", muscles: ["biceps", "triceps"] },
    ],
  },
  B: {
    title: "Pierna · Cuadriceps",
    exercises: [
      { id: "sentadilla-prensa", name: "Sentadilla o prensa", sets: "4 x 8-10", notes: "Profundidad controlada", imageQuery: "sentadilla prensa tecnica", pattern: "squat", muscles: ["quads", "glutes"] },
      { id: "peso-muerto-rumano", name: "Peso muerto rumano", sets: "3 x 10", notes: "Cadencia 3-1-1, femoral", imageQuery: "peso muerto rumano tecnica", pattern: "hinge", muscles: ["hamstrings", "glutes", "back"] },
      { id: "extension-cuadriceps", name: "Extensiones de cuadriceps", sets: "3 x 12-15", notes: "Aprieta arriba 1s", imageQuery: "extension de cuadriceps maquina tecnica", pattern: "legExtension", muscles: ["quads"] },
      { id: "gemelos-pie", name: "Gemelos de pie", sets: "4 x 15", notes: "Rango completo", imageQuery: "gemelos de pie maquina tecnica", pattern: "calfRaise", muscles: ["calves"] },
      { id: "plancha", name: "Plancha", sets: "3 x 45-60s", notes: "Core firme, sin caer cadera", imageQuery: "plancha abdominal tecnica", pattern: "core", muscles: ["abs"] },
    ],
  },
  C: {
    title: "Torso · Tiron (Hipertrofia)",
    exercises: [
      { id: "press-inclinado-mancuerna", name: "Press inclinado mancuernas", sets: "3 x 10-12", notes: "Pecho superior", imageQuery: "press inclinado mancuernas tecnica", pattern: "press", muscles: ["chest", "shoulders", "triceps"] },
      { id: "dominadas-supinas", name: "Dominadas o jalon supino", sets: "3 x 8-10", notes: "Recorrido completo, espalda", imageQuery: "dominadas supinas tecnica", pattern: "pulldown", muscles: ["back", "biceps"] },
      { id: "elevaciones-laterales", name: "Elevaciones laterales", sets: "4 x 12-15", notes: "Deltoides para hombros anchos", imageQuery: "elevaciones laterales mancuernas tecnica", pattern: "lateralRaise", muscles: ["shoulders"] },
      { id: "cruces-polea", name: "Cruces en polea", sets: "3 x 12", notes: "Aprieta pecho en el centro", imageQuery: "cruces en polea tecnica", pattern: "lateralRaise", muscles: ["chest", "shoulders"] },
      { id: "pajaros-hombro", name: "Pajaros / hombro posterior", sets: "3 x 15", notes: "Postura y detalle trasero", imageQuery: "pajaros hombro posterior tecnica", pattern: "lateralRaise", muscles: ["shoulders", "back"] },
    ],
  },
  D: {
    title: "Pierna · Femoral/Gluteo",
    exercises: [
      { id: "hip-thrust", name: "Hip thrust", sets: "3 x 10-12", notes: "Subida explosiva, aprieta gluteo", imageQuery: "hip thrust tecnica", pattern: "hipThrust", muscles: ["glutes", "hamstrings"] },
      { id: "zancadas-caminando", name: "Zancadas caminando", sets: "3 x 12 pasos/pierna", notes: "Tronco erguido", imageQuery: "zancadas caminando mancuernas tecnica", pattern: "squat", muscles: ["quads", "glutes", "hamstrings"] },
      { id: "curl-femoral", name: "Curl femoral", sets: "3 x 12", notes: "Control en la bajada", imageQuery: "curl femoral maquina tecnica", pattern: "legExtension", muscles: ["hamstrings"] },
      { id: "gemelo-sentado", name: "Gemelo sentado", sets: "4 x 12", notes: "Soleo, pausa abajo", imageQuery: "gemelo sentado maquina tecnica", pattern: "calfRaise", muscles: ["calves"] },
      { id: "elevacion-piernas-abdomen", name: "Elevacion de piernas (abdomen)", sets: "3 x al fallo", notes: "Sin balanceo", imageQuery: "elevacion de piernas abdomen tecnica", pattern: "core", muscles: ["abs"] },
    ],
  },
};

export const weekPlan: DayPlan[] = [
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

export const MUSCLE_LABELS: Record<MuscleGroup, string> = {
  chest: "Pecho",
  shoulders: "Hombros",
  back: "Espalda",
  biceps: "Bíceps",
  triceps: "Tríceps",
  abs: "Abdomen",
  quads: "Cuádriceps",
  hamstrings: "Femoral",
  glutes: "Glúteo",
  calves: "Gemelos",
};

export function getPlanForDate(date: Date): DayPlan {
  const index = (date.getDay() + 6) % 7;
  return weekPlan[index];
}

export function getStrengthForPlan(plan: DayPlan): StrengthTemplate | null {
  return plan.strengthKey ? strengthTemplates[plan.strengthKey] : null;
}

// Numero de series desde un texto tipo "3 x 8-10" o "4 x 15".
function parseSetCount(sets: string): number {
  const match = sets.match(/^\s*(\d+)/);
  return match ? Number(match[1]) : 0;
}

// Volumen semanal planificado por grupo muscular (series/semana), la metrica
// habitual para valorar el estimulo de hipertrofia de un programa.
export function getWeeklyMuscleVolume(): { muscle: MuscleGroup; sets: number }[] {
  const totals = new Map<MuscleGroup, number>();
  for (const day of weekPlan) {
    if (!day.strengthKey) {
      continue;
    }
    for (const exercise of strengthTemplates[day.strengthKey].exercises) {
      const count = parseSetCount(exercise.sets);
      for (const muscle of exercise.muscles) {
        totals.set(muscle, (totals.get(muscle) ?? 0) + count);
      }
    }
  }
  return [...totals.entries()]
    .map(([muscle, sets]) => ({ muscle, sets }))
    .sort((left, right) => right.sets - left.sets);
}
