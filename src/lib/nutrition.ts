// Capa de datos y calculo de nutricion, compartida por el panel de Nutricion
// y el resumen del dashboard (fuente unica para no duplicar el deficit/macros).

export const NUTRITION_STORAGE_KEY = "trainvic-nutrition-v1";
const WEIGHT_STORAGE_KEY = "trainvic-weight-control-v1";

// 1 kg de grasa ~= 7700 kcal. Repartido por dia da el deficit diario objetivo.
export const KCAL_PER_KG_FAT = 7700;
export const KCAL_PER_G_PROTEIN = 4;
export const KCAL_PER_G_CARB = 4;
export const KCAL_PER_G_FAT = 9;

// Hidratacion: objetivo de vasos al dia (1 vaso ~= 250 ml).
export const WATER_GOAL_GLASSES = 8;
export const ML_PER_GLASS = 250;

export type Sex = "male" | "female";

export type ActivityLevel = {
  id: string;
  label: string;
  factor: number;
};

export const ACTIVITY_LEVELS: ActivityLevel[] = [
  { id: "sedentary", label: "Sedentario (oficina)", factor: 1.2 },
  { id: "light", label: "Ligero (1-2 entrenos/sem)", factor: 1.375 },
  { id: "moderate", label: "Moderado (4 entrenos + bici)", factor: 1.55 },
  { id: "high", label: "Alto (entreno diario duro)", factor: 1.725 },
];

export const LOSS_RATES = [0.5, 0.75, 1] as const;
export type LossRate = (typeof LOSS_RATES)[number];

export type NutritionSettings = {
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  activityId: string;
  weeklyLossKg: LossRate;
  proteinTargetG: number;
  fatTargetG: number;
};

export type FoodEntry = {
  id: string;
  name: string;
  proteinG: number;
  carbsG: number;
  fatG: number;
};

export type NutritionStore = {
  settings: NutritionSettings;
  days: Record<string, FoodEntry[]>;
  water: Record<string, number>;
  favorites: FoodEntry[];
};

// Perfil inicial del usuario (spec): 1.73 m, 95 kg, recomposicion agresiva,
// alta proteina (~190 g), ciclismo como cardio.
export const DEFAULT_SETTINGS: NutritionSettings = {
  sex: "male",
  age: 30,
  heightCm: 173,
  weightKg: 95,
  activityId: "moderate",
  weeklyLossKg: 0.75,
  proteinTargetG: 190,
  fatTargetG: 75,
};

// Valores aproximados (g por racion indicada). Edita o usa el formulario
// personalizado para tus alimentos exactos.
export const QUICK_FOODS: FoodEntry[] = [
  // Proteina principal
  { id: "preset-pollo", name: "Pechuga pollo 150 g", proteinG: 46, carbsG: 0, fatG: 5 },
  { id: "preset-pavo", name: "Pavo 150 g", proteinG: 46, carbsG: 0, fatG: 3 },
  { id: "preset-ternera", name: "Ternera magra 150 g", proteinG: 38, carbsG: 0, fatG: 9 },
  { id: "preset-salmon", name: "Salmon 150 g", proteinG: 31, carbsG: 0, fatG: 20 },
  { id: "preset-atun", name: "Atun lata 120 g", proteinG: 26, carbsG: 0, fatG: 3 },
  { id: "preset-huevos", name: "3 huevos", proteinG: 19, carbsG: 1, fatG: 15 },
  { id: "preset-claras", name: "Claras 200 ml", proteinG: 22, carbsG: 2, fatG: 0 },
  { id: "preset-yogur", name: "Yogur griego 0% 200 g", proteinG: 20, carbsG: 8, fatG: 0 },
  { id: "preset-requeson", name: "Requeson 200 g", proteinG: 22, carbsG: 6, fatG: 4 },
  { id: "preset-shake", name: "Batido proteina", proteinG: 25, carbsG: 3, fatG: 2 },
  // Carbohidratos complejos
  { id: "preset-arroz", name: "Arroz cocido 200 g", proteinG: 5, carbsG: 56, fatG: 1 },
  { id: "preset-avena", name: "Avena 80 g", proteinG: 11, carbsG: 49, fatG: 6 },
  { id: "preset-patata", name: "Patata cocida 200 g", proteinG: 4, carbsG: 34, fatG: 0 },
  { id: "preset-boniato", name: "Boniato 200 g", proteinG: 3, carbsG: 40, fatG: 0 },
  { id: "preset-lentejas", name: "Lentejas cocidas 200 g", proteinG: 18, carbsG: 40, fatG: 1 },
  { id: "preset-garbanzos", name: "Garbanzos cocidos 200 g", proteinG: 18, carbsG: 44, fatG: 5 },
  { id: "preset-pan", name: "Pan integral 60 g", proteinG: 8, carbsG: 28, fatG: 2 },
  { id: "preset-platano", name: "Platano", proteinG: 1, carbsG: 27, fatG: 0 },
  // Grasas saludables
  { id: "preset-aguacate", name: "1/2 aguacate", proteinG: 2, carbsG: 9, fatG: 15 },
  { id: "preset-almendras", name: "Almendras 30 g", proteinG: 6, carbsG: 6, fatG: 15 },
  { id: "preset-aceite", name: "Aceite oliva 1 cda", proteinG: 0, carbsG: 0, fatG: 14 },
];

export function nutritionDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseNumber(value: string): number | null {
  const normalized = value.replace(",", ".").trim();
  if (!normalized) {
    return null;
  }
  const numeric = Number(normalized);
  return Number.isFinite(numeric) ? numeric : null;
}

export function clampNonNegative(value: number): number {
  return value < 0 ? 0 : value;
}

export function sanitizeFoodEntry(value: unknown): FoodEntry | null {
  const candidate = value as Partial<FoodEntry>;
  if (typeof candidate?.id !== "string" || typeof candidate?.name !== "string") {
    return null;
  }
  return {
    id: candidate.id,
    name: candidate.name,
    proteinG: typeof candidate.proteinG === "number" ? candidate.proteinG : 0,
    carbsG: typeof candidate.carbsG === "number" ? candidate.carbsG : 0,
    fatG: typeof candidate.fatG === "number" ? candidate.fatG : 0,
  } satisfies FoodEntry;
}

// Lee el ultimo peso y la altura del panel de Control de peso si existen,
// para no pedir dos veces el mismo dato.
export function readWeightPanelProfile(): { weightKg: number | null; heightCm: number | null } {
  if (typeof window === "undefined") {
    return { weightKg: null, heightCm: null };
  }
  try {
    const raw = window.localStorage.getItem(WEIGHT_STORAGE_KEY);
    if (!raw) {
      return { weightKg: null, heightCm: null };
    }
    const parsed = JSON.parse(raw) as {
      entries?: Array<{ date?: string; weightKg?: number }>;
      heightCm?: number;
    };
    const entries = Array.isArray(parsed.entries) ? parsed.entries : [];
    const latest = entries
      .filter((entry) => typeof entry?.weightKg === "number" && typeof entry?.date === "string")
      .sort((left, right) => (left.date ?? "").localeCompare(right.date ?? ""))
      .at(-1);
    return {
      weightKg: typeof latest?.weightKg === "number" ? latest.weightKg : null,
      heightCm: typeof parsed.heightCm === "number" ? parsed.heightCm : null,
    };
  } catch {
    return { weightKg: null, heightCm: null };
  }
}

export function readNutritionStore(): NutritionStore {
  const base: NutritionStore = {
    settings: { ...DEFAULT_SETTINGS },
    days: {},
    water: {},
    favorites: [],
  };
  if (typeof window === "undefined") {
    return base;
  }

  try {
    const raw = window.localStorage.getItem(NUTRITION_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Partial<NutritionStore>) : {};
    const storedSettings = (parsed.settings ?? {}) as Partial<NutritionSettings>;

    const settings: NutritionSettings = {
      sex: storedSettings.sex === "female" ? "female" : "male",
      age: typeof storedSettings.age === "number" ? storedSettings.age : DEFAULT_SETTINGS.age,
      heightCm:
        typeof storedSettings.heightCm === "number"
          ? storedSettings.heightCm
          : DEFAULT_SETTINGS.heightCm,
      weightKg:
        typeof storedSettings.weightKg === "number"
          ? storedSettings.weightKg
          : DEFAULT_SETTINGS.weightKg,
      activityId:
        typeof storedSettings.activityId === "string"
          ? storedSettings.activityId
          : DEFAULT_SETTINGS.activityId,
      weeklyLossKg: LOSS_RATES.includes(storedSettings.weeklyLossKg as LossRate)
        ? (storedSettings.weeklyLossKg as LossRate)
        : DEFAULT_SETTINGS.weeklyLossKg,
      proteinTargetG:
        typeof storedSettings.proteinTargetG === "number"
          ? storedSettings.proteinTargetG
          : DEFAULT_SETTINGS.proteinTargetG,
      fatTargetG:
        typeof storedSettings.fatTargetG === "number"
          ? storedSettings.fatTargetG
          : DEFAULT_SETTINGS.fatTargetG,
    };

    const days: Record<string, FoodEntry[]> = {};
    const rawDays = parsed.days ?? {};
    for (const [dateKey, entries] of Object.entries(rawDays)) {
      if (!Array.isArray(entries)) {
        continue;
      }
      days[dateKey] = entries
        .map(sanitizeFoodEntry)
        .filter((entry): entry is FoodEntry => entry !== null);
    }

    // Si el panel de peso tiene datos mas recientes, los usamos como base.
    const fromWeightPanel = readWeightPanelProfile();
    if (!raw && fromWeightPanel.weightKg !== null) {
      settings.weightKg = fromWeightPanel.weightKg;
    }
    if (!raw && fromWeightPanel.heightCm !== null) {
      settings.heightCm = fromWeightPanel.heightCm;
    }

    const water: Record<string, number> = {};
    const rawWater = parsed.water ?? {};
    for (const [dateKey, glasses] of Object.entries(rawWater)) {
      if (typeof glasses === "number" && glasses > 0) {
        water[dateKey] = Math.round(glasses);
      }
    }

    const favorites = Array.isArray(parsed.favorites)
      ? parsed.favorites
          .map(sanitizeFoodEntry)
          .filter((entry): entry is FoodEntry => entry !== null)
      : [];

    return { settings, days, water, favorites };
  } catch {
    return base;
  }
}

export function getBmr(settings: NutritionSettings): number {
  // Mifflin-St Jeor
  const base = 10 * settings.weightKg + 6.25 * settings.heightCm - 5 * settings.age;
  return settings.sex === "male" ? base + 5 : base - 161;
}

export function entryKcal(entry: { proteinG: number; carbsG: number; fatG: number }): number {
  return (
    entry.proteinG * KCAL_PER_G_PROTEIN +
    entry.carbsG * KCAL_PER_G_CARB +
    entry.fatG * KCAL_PER_G_FAT
  );
}

export function sumEntries(entries: FoodEntry[]) {
  return entries.reduce(
    (totals, entry) => ({
      proteinG: totals.proteinG + entry.proteinG,
      carbsG: totals.carbsG + entry.carbsG,
      fatG: totals.fatG + entry.fatG,
      kcal: totals.kcal + entryKcal(entry),
    }),
    { proteinG: 0, carbsG: 0, fatG: 0, kcal: 0 },
  );
}

export type NutritionTargets = {
  bmr: number;
  tdee: number;
  targetKcal: number;
  floorKcal: number;
  deficitFloored: boolean;
  dailyDeficit: number;
  proteinKcal: number;
  fatKcal: number;
  carbsTargetG: number;
  proteinPerKg: number;
};

export function computeNutritionTargets(settings: NutritionSettings): NutritionTargets {
  const activity =
    ACTIVITY_LEVELS.find((level) => level.id === settings.activityId) ?? ACTIVITY_LEVELS[2];
  const bmr = getBmr(settings);
  const tdee = bmr * activity.factor;
  const rawTargetKcal = tdee - (settings.weeklyLossKg * KCAL_PER_KG_FAT) / 7;
  // Suelo de seguridad: no bajar de un deficit agresivo razonable.
  const floorKcal = Math.max(bmr * 1.1, 1500);
  const targetKcal = Math.max(rawTargetKcal, floorKcal);
  const proteinKcal = settings.proteinTargetG * KCAL_PER_G_PROTEIN;
  const fatKcal = settings.fatTargetG * KCAL_PER_G_FAT;

  return {
    bmr,
    tdee,
    targetKcal,
    floorKcal,
    deficitFloored: rawTargetKcal < floorKcal,
    dailyDeficit: tdee - targetKcal,
    proteinKcal,
    fatKcal,
    carbsTargetG: clampNonNegative(
      Math.round((targetKcal - proteinKcal - fatKcal) / KCAL_PER_G_CARB),
    ),
    proteinPerKg: settings.weightKg > 0 ? settings.proteinTargetG / settings.weightKg : 0,
  };
}

export type NutritionDaySummary = {
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  targetKcal: number;
  proteinTargetG: number;
  carbsTargetG: number;
  fatTargetG: number;
  glasses: number;
  waterGoalGlasses: number;
  hasEntries: boolean;
};

// Resumen de un dia listo para el dashboard.
export function getNutritionDaySummary(store: NutritionStore, dateKey: string): NutritionDaySummary {
  const targets = computeNutritionTargets(store.settings);
  const entries = store.days[dateKey] ?? [];
  const totals = sumEntries(entries);
  return {
    kcal: totals.kcal,
    proteinG: totals.proteinG,
    carbsG: totals.carbsG,
    fatG: totals.fatG,
    targetKcal: targets.targetKcal,
    proteinTargetG: store.settings.proteinTargetG,
    carbsTargetG: targets.carbsTargetG,
    fatTargetG: store.settings.fatTargetG,
    glasses: store.water[dateKey] ?? 0,
    waterGoalGlasses: WATER_GOAL_GLASSES,
    hasEntries: entries.length > 0,
  };
}
