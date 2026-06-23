"use client";

import { useEffect, useMemo, useState } from "react";

import styles from "./nutrition-panel.module.css";

const NUTRITION_STORAGE_KEY = "trainvic-nutrition-v1";
const WEIGHT_STORAGE_KEY = "trainvic-weight-control-v1";

// 1 kg de grasa ~= 7700 kcal. Repartido por dia da el deficit diario objetivo.
const KCAL_PER_KG_FAT = 7700;
const KCAL_PER_G_PROTEIN = 4;
const KCAL_PER_G_CARB = 4;
const KCAL_PER_G_FAT = 9;

const WEEKDAY_INITIALS = ["D", "L", "M", "X", "J", "V", "S"];

type Sex = "male" | "female";

type ActivityLevel = {
  id: string;
  label: string;
  factor: number;
};

const ACTIVITY_LEVELS: ActivityLevel[] = [
  { id: "sedentary", label: "Sedentario (oficina)", factor: 1.2 },
  { id: "light", label: "Ligero (1-2 entrenos/sem)", factor: 1.375 },
  { id: "moderate", label: "Moderado (4 entrenos + bici)", factor: 1.55 },
  { id: "high", label: "Alto (entreno diario duro)", factor: 1.725 },
];

const LOSS_RATES = [0.5, 0.75, 1] as const;
type LossRate = (typeof LOSS_RATES)[number];

type NutritionSettings = {
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  activityId: string;
  weeklyLossKg: LossRate;
  proteinTargetG: number;
  fatTargetG: number;
};

type FoodEntry = {
  id: string;
  name: string;
  proteinG: number;
  carbsG: number;
  fatG: number;
};

type NutritionStore = {
  settings: NutritionSettings;
  days: Record<string, FoodEntry[]>;
  water: Record<string, number>;
  favorites: FoodEntry[];
};

function sanitizeFoodEntry(value: unknown): FoodEntry | null {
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

// Hidratacion: objetivo de vasos al dia (1 vaso ~= 250 ml).
const WATER_GOAL_GLASSES = 8;
const ML_PER_GLASS = 250;

// Perfil inicial del usuario (spec): 1.73 m, 95 kg, recomposicion agresiva,
// alta proteina (~190 g), ciclismo como cardio.
const DEFAULT_SETTINGS: NutritionSettings = {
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
const QUICK_FOODS: FoodEntry[] = [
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

function toDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function safeNumber(value: string): number | null {
  const normalized = value.replace(",", ".").trim();
  if (!normalized) {
    return null;
  }
  const numeric = Number(normalized);
  return Number.isFinite(numeric) ? numeric : null;
}

function clampNonNegative(value: number): number {
  return value < 0 ? 0 : value;
}

// Lee el ultimo peso y la altura del panel de Control de peso si existen,
// para no pedir dos veces el mismo dato.
function readWeightPanelProfile(): { weightKg: number | null; heightCm: number | null } {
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

function readStore(): NutritionStore {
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
        .map((entry) => {
          const candidate = entry as Partial<FoodEntry>;
          if (typeof candidate.id !== "string" || typeof candidate.name !== "string") {
            return null;
          }
          return {
            id: candidate.id,
            name: candidate.name,
            proteinG: typeof candidate.proteinG === "number" ? candidate.proteinG : 0,
            carbsG: typeof candidate.carbsG === "number" ? candidate.carbsG : 0,
            fatG: typeof candidate.fatG === "number" ? candidate.fatG : 0,
          } satisfies FoodEntry;
        })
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

function getBmr(settings: NutritionSettings): number {
  // Mifflin-St Jeor
  const base = 10 * settings.weightKg + 6.25 * settings.heightCm - 5 * settings.age;
  return settings.sex === "male" ? base + 5 : base - 161;
}

function entryKcal(entry: { proteinG: number; carbsG: number; fatG: number }): number {
  return (
    entry.proteinG * KCAL_PER_G_PROTEIN +
    entry.carbsG * KCAL_PER_G_CARB +
    entry.fatG * KCAL_PER_G_FAT
  );
}

function sumEntries(entries: FoodEntry[]) {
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

function ringColor(ratio: number): string {
  if (ratio > 1.08) {
    return "var(--danger-2)";
  }
  if (ratio >= 0.85) {
    return "#34d399";
  }
  return "var(--brand-2)";
}

function MacroBar({
  label,
  current,
  target,
  unit,
}: {
  label: string;
  current: number;
  target: number;
  unit: string;
}) {
  const ratio = target > 0 ? current / target : 0;
  const width = Math.min(ratio, 1) * 100;
  const over = current > target * 1.02;
  return (
    <div className={styles.macroBar}>
      <div className={styles.macroBarTop}>
        <span>{label}</span>
        <strong>
          {Math.round(current)}
          <small>
            {" "}
            / {Math.round(target)} {unit}
          </small>
        </strong>
      </div>
      <div className={styles.macroTrack}>
        <div
          className={styles.macroFill}
          style={{ width: `${Math.max(width, 3)}%`, background: ringColor(ratio) }}
        />
      </div>
      <small className={over ? styles.macroOver : styles.macroHint}>
        {over
          ? `Te pasaste ${Math.round(current - target)} ${unit}`
          : `Faltan ${Math.max(Math.round(target - current), 0)} ${unit}`}
      </small>
    </div>
  );
}

export function NutritionPanel() {
  const [store, setStore] = useState<NutritionStore>(() => readStore());
  const [selectedDate, setSelectedDate] = useState(() => toDateKey(new Date()));
  const [message, setMessage] = useState(
    "Ajusta tu deficit y registra lo que comes para sostener la proteina alta.",
  );
  const [foodForm, setFoodForm] = useState({ name: "", proteinG: "", carbsG: "", fatG: "" });
  const [saveFav, setSaveFav] = useState(false);

  useEffect(() => {
    window.localStorage.setItem(NUTRITION_STORAGE_KEY, JSON.stringify(store));
  }, [store]);

  const { settings } = store;
  const activity =
    ACTIVITY_LEVELS.find((level) => level.id === settings.activityId) ?? ACTIVITY_LEVELS[2];

  const bmr = useMemo(() => getBmr(settings), [settings]);
  const tdee = bmr * activity.factor;
  const rawTargetKcal = tdee - (settings.weeklyLossKg * KCAL_PER_KG_FAT) / 7;
  // Suelo de seguridad: no bajar de un deficit agresivo razonable.
  const floorKcal = Math.max(bmr * 1.1, 1500);
  const targetKcal = Math.max(rawTargetKcal, floorKcal);
  const deficitFloored = rawTargetKcal < floorKcal;
  const dailyDeficit = tdee - targetKcal;

  const proteinKcal = settings.proteinTargetG * KCAL_PER_G_PROTEIN;
  const fatKcal = settings.fatTargetG * KCAL_PER_G_FAT;
  const carbsTargetG = clampNonNegative(
    Math.round((targetKcal - proteinKcal - fatKcal) / KCAL_PER_G_CARB),
  );
  const proteinPerKg = settings.weightKg > 0 ? settings.proteinTargetG / settings.weightKg : 0;

  const todayEntries = useMemo(
    () => store.days[selectedDate] ?? [],
    [store.days, selectedDate],
  );
  const todayTotals = useMemo(() => sumEntries(todayEntries), [todayEntries]);

  const week = useMemo(() => {
    const today = new Date(`${selectedDate}T00:00:00`);
    const days: { key: string; label: string; kcal: number; proteinG: number }[] = [];
    for (let offset = 6; offset >= 0; offset -= 1) {
      const date = new Date(today);
      date.setDate(date.getDate() - offset);
      const totals = sumEntries(store.days[toDateKey(date)] ?? []);
      days.push({
        key: toDateKey(date),
        label: WEEKDAY_INITIALS[date.getDay()],
        kcal: totals.kcal,
        proteinG: totals.proteinG,
      });
    }
    return days;
  }, [selectedDate, store.days]);
  const trackedDays = week.filter((day) => day.kcal > 0).length;
  const avgKcal =
    trackedDays > 0
      ? Math.round(week.reduce((sum, day) => sum + day.kcal, 0) / trackedDays)
      : 0;
  const proteinDaysHit = week.filter(
    (day) => day.proteinG > 0 && day.proteinG >= settings.proteinTargetG * 0.9,
  ).length;
  const weekChartMax = Math.max(targetKcal, ...week.map((day) => day.kcal), 1) * 1.12;

  function updateSetting<Key extends keyof NutritionSettings>(
    key: Key,
    value: NutritionSettings[Key],
  ) {
    setStore((current) => ({
      ...current,
      settings: { ...current.settings, [key]: value },
    }));
  }

  function syncWeightFromPanel() {
    const profile = readWeightPanelProfile();
    if (profile.weightKg === null && profile.heightCm === null) {
      setMessage("Aun no hay datos en el panel de Control de peso.");
      return;
    }
    setStore((current) => ({
      ...current,
      settings: {
        ...current.settings,
        weightKg: profile.weightKg ?? current.settings.weightKg,
        heightCm: profile.heightCm ?? current.settings.heightCm,
      },
    }));
    setMessage("Peso y altura importados del panel de Control de peso.");
  }

  function addFoodEntry(entry: FoodEntry) {
    setStore((current) => ({
      ...current,
      days: {
        ...current.days,
        [selectedDate]: [...(current.days[selectedDate] ?? []), entry],
      },
    }));
  }

  function handleAddCustomFood() {
    const name = foodForm.name.trim();
    const proteinG = safeNumber(foodForm.proteinG) ?? 0;
    const carbsG = safeNumber(foodForm.carbsG) ?? 0;
    const fatG = safeNumber(foodForm.fatG) ?? 0;
    if (!name) {
      setMessage("Ponle un nombre a la comida.");
      return;
    }
    if (proteinG === 0 && carbsG === 0 && fatG === 0) {
      setMessage("Indica al menos un macro.");
      return;
    }
    const entry: FoodEntry = {
      id: globalThis.crypto.randomUUID(),
      name,
      proteinG: clampNonNegative(proteinG),
      carbsG: clampNonNegative(carbsG),
      fatG: clampNonNegative(fatG),
    };
    addFoodEntry(entry);
    if (saveFav) {
      saveFavorite(entry);
    }
    setFoodForm({ name: "", proteinG: "", carbsG: "", fatG: "" });
    setMessage(saveFav ? `Anadido y guardado en favoritos: ${name}.` : `Anadido: ${name}.`);
  }

  function addQuickFood(preset: FoodEntry) {
    addFoodEntry({ ...preset, id: globalThis.crypto.randomUUID() });
    setMessage(`Anadido: ${preset.name}.`);
  }

  function saveFavorite(entry: FoodEntry) {
    setStore((current) => {
      const exists = current.favorites.some(
        (favorite) => favorite.name.toLowerCase() === entry.name.toLowerCase(),
      );
      if (exists) {
        return current;
      }
      return {
        ...current,
        favorites: [...current.favorites, { ...entry, id: globalThis.crypto.randomUUID() }],
      };
    });
  }

  function removeFavorite(id: string) {
    setStore((current) => ({
      ...current,
      favorites: current.favorites.filter((favorite) => favorite.id !== id),
    }));
  }

  function saveEntryAsFavorite(entry: FoodEntry) {
    saveFavorite(entry);
    setMessage(`Guardado en favoritos: ${entry.name}.`);
  }

  function removeFoodEntry(id: string) {
    setStore((current) => ({
      ...current,
      days: {
        ...current.days,
        [selectedDate]: (current.days[selectedDate] ?? []).filter((entry) => entry.id !== id),
      },
    }));
  }

  function changeWater(delta: number) {
    setStore((current) => {
      const next = Math.max(0, (current.water[selectedDate] ?? 0) + delta);
      const water = { ...current.water };
      if (next === 0) {
        delete water[selectedDate];
      } else {
        water[selectedDate] = next;
      }
      return { ...current, water };
    });
  }

  const kcalRatio = targetKcal > 0 ? todayTotals.kcal / targetKcal : 0;
  const kcalRemaining = Math.round(targetKcal - todayTotals.kcal);
  const glasses = store.water[selectedDate] ?? 0;
  const waterLiters = (glasses * ML_PER_GLASS) / 1000;

  return (
    <section className={styles.panel}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>Nutricion</p>
          <h2>Deficit calorico y macros para recomposicion</h2>
          <p className={styles.copy}>
            Deficit moderado para perder {settings.weeklyLossKg} kg/semana manteniendo proteina alta
            ({proteinPerKg.toFixed(1)} g/kg). Los carbohidratos se calculan solos con las calorias
            restantes.
          </p>
        </div>

        <div className={styles.kcalCard}>
          <span>Objetivo diario</span>
          <strong>{Math.round(targetKcal)} kcal</strong>
          <p>
            TDEE {Math.round(tdee)} · deficit -{Math.round(dailyDeficit)} kcal/dia
          </p>
          {deficitFloored ? (
            <small className={styles.kcalWarn}>
              Ajustado al suelo de seguridad ({Math.round(floorKcal)} kcal). Baja el ritmo semanal.
            </small>
          ) : null}
        </div>
      </header>

      <p className={styles.message}>{message}</p>

      <section className={styles.mainGrid}>
        <article className={styles.settingsCard}>
          <div className={styles.cardHead}>
            <div>
              <p className={styles.cardEyebrow}>Calculadora</p>
              <h3>Tu deficit</h3>
            </div>
            <button type="button" className={styles.ghostButton} onClick={syncWeightFromPanel}>
              Importar peso
            </button>
          </div>

          <div className={styles.formGrid}>
            <label className={styles.field}>
              <span>Sexo</span>
              <select
                value={settings.sex}
                onChange={(event) => updateSetting("sex", event.currentTarget.value as Sex)}
              >
                <option value="male">Hombre</option>
                <option value="female">Mujer</option>
              </select>
            </label>
            <label className={styles.field}>
              <span>Edad</span>
              <input
                type="number"
                inputMode="numeric"
                value={settings.age}
                onChange={(event) => updateSetting("age", safeNumber(event.currentTarget.value) ?? settings.age)}
              />
            </label>
            <label className={styles.field}>
              <span>Altura (cm)</span>
              <input
                type="number"
                inputMode="decimal"
                value={settings.heightCm}
                onChange={(event) =>
                  updateSetting("heightCm", safeNumber(event.currentTarget.value) ?? settings.heightCm)
                }
              />
            </label>
            <label className={styles.field}>
              <span>Peso (kg)</span>
              <input
                type="number"
                inputMode="decimal"
                step="0.1"
                value={settings.weightKg}
                onChange={(event) =>
                  updateSetting("weightKg", safeNumber(event.currentTarget.value) ?? settings.weightKg)
                }
              />
            </label>
          </div>

          <label className={styles.field}>
            <span>Nivel de actividad</span>
            <select
              value={settings.activityId}
              onChange={(event) => updateSetting("activityId", event.currentTarget.value)}
            >
              {ACTIVITY_LEVELS.map((level) => (
                <option key={level.id} value={level.id}>
                  {level.label} (x{level.factor})
                </option>
              ))}
            </select>
          </label>

          <div className={styles.field}>
            <span>Ritmo de perdida</span>
            <div className={styles.segmented}>
              {LOSS_RATES.map((rate) => (
                <button
                  key={rate}
                  type="button"
                  className={settings.weeklyLossKg === rate ? styles.segmentActive : styles.segment}
                  onClick={() => updateSetting("weeklyLossKg", rate)}
                >
                  {rate} kg/sem
                </button>
              ))}
            </div>
          </div>

          <div className={styles.formGrid}>
            <label className={styles.field}>
              <span>Objetivo proteina (g)</span>
              <input
                type="number"
                inputMode="numeric"
                value={settings.proteinTargetG}
                onChange={(event) =>
                  updateSetting(
                    "proteinTargetG",
                    clampNonNegative(safeNumber(event.currentTarget.value) ?? settings.proteinTargetG),
                  )
                }
              />
            </label>
            <label className={styles.field}>
              <span>Objetivo grasas (g)</span>
              <input
                type="number"
                inputMode="numeric"
                value={settings.fatTargetG}
                onChange={(event) =>
                  updateSetting(
                    "fatTargetG",
                    clampNonNegative(safeNumber(event.currentTarget.value) ?? settings.fatTargetG),
                  )
                }
              />
            </label>
          </div>

          <div className={styles.targetStrip}>
            <article>
              <span>BMR</span>
              <strong>{Math.round(bmr)}</strong>
              <small>kcal en reposo</small>
            </article>
            <article>
              <span>Proteina</span>
              <strong>{settings.proteinTargetG} g</strong>
              <small>{proteinPerKg.toFixed(1)} g/kg</small>
            </article>
            <article>
              <span>Carbohidratos</span>
              <strong>{carbsTargetG} g</strong>
              <small>resto de kcal</small>
            </article>
            <article>
              <span>Grasas</span>
              <strong>{settings.fatTargetG} g</strong>
              <small>{Math.round(fatKcal)} kcal</small>
            </article>
          </div>
        </article>

        <article className={styles.todayCard}>
          <div className={styles.cardHead}>
            <div>
              <p className={styles.cardEyebrow}>Registro</p>
              <h3>Hoy</h3>
            </div>
            <input
              type="date"
              className={styles.dateInput}
              value={selectedDate}
              onChange={(event) => setSelectedDate(event.currentTarget.value)}
            />
          </div>

          <div className={styles.kcalSummary}>
            <div>
              <strong style={{ color: ringColor(kcalRatio) }}>{Math.round(todayTotals.kcal)}</strong>
              <span>/ {Math.round(targetKcal)} kcal</span>
            </div>
            <p className={kcalRemaining < 0 ? styles.kcalOver : styles.kcalLeft}>
              {kcalRemaining >= 0
                ? `Te quedan ${kcalRemaining} kcal`
                : `Te pasaste ${Math.abs(kcalRemaining)} kcal`}
            </p>
          </div>

          <div className={styles.macroBars}>
            <MacroBar label="Proteina" current={todayTotals.proteinG} target={settings.proteinTargetG} unit="g" />
            <MacroBar label="Carbohidratos" current={todayTotals.carbsG} target={carbsTargetG} unit="g" />
            <MacroBar label="Grasas" current={todayTotals.fatG} target={settings.fatTargetG} unit="g" />
          </div>

          <div className={styles.hydration}>
            <div className={styles.hydrationTop}>
              <span className={styles.subLabel}>Hidratación</span>
              <strong>
                {glasses}/{WATER_GOAL_GLASSES} vasos · {waterLiters.toFixed(2)} L
              </strong>
            </div>
            <div className={styles.glassRow}>
              {Array.from({ length: WATER_GOAL_GLASSES }).map((_, index) => (
                <span
                  key={index}
                  className={index < glasses ? styles.glassFull : styles.glassEmpty}
                  aria-hidden="true"
                />
              ))}
              {glasses > WATER_GOAL_GLASSES ? (
                <span className={styles.glassExtra}>+{glasses - WATER_GOAL_GLASSES}</span>
              ) : null}
            </div>
            <div className={styles.hydrationActions}>
              <button type="button" className={styles.waterButton} onClick={() => changeWater(-1)}>
                −
              </button>
              <button
                type="button"
                className={styles.waterButtonPrimary}
                onClick={() => changeWater(1)}
              >
                + vaso (250 ml)
              </button>
            </div>
          </div>

          {store.favorites.length > 0 ? (
            <div className={styles.quickFoods}>
              <p className={styles.subLabel}>Tus favoritos</p>
              <div className={styles.quickChips}>
                {store.favorites.map((favorite) => (
                  <span key={favorite.id} className={styles.favChip}>
                    <button
                      type="button"
                      className={styles.favChipAdd}
                      onClick={() => addQuickFood(favorite)}
                    >
                      {favorite.name}
                      <small>{Math.round(entryKcal(favorite))} kcal</small>
                    </button>
                    <button
                      type="button"
                      className={styles.favChipRemove}
                      aria-label={`Quitar favorito ${favorite.name}`}
                      onClick={() => removeFavorite(favorite.id)}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          <div className={styles.quickFoods}>
            <p className={styles.subLabel}>Anadir rapido</p>
            <div className={styles.quickChips}>
              {QUICK_FOODS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className={styles.quickChip}
                  onClick={() => addQuickFood(preset)}
                >
                  {preset.name}
                  <small>{Math.round(entryKcal(preset))} kcal</small>
                </button>
              ))}
            </div>
          </div>

          <div className={styles.foodForm}>
            <input
              type="text"
              placeholder="Comida personalizada"
              value={foodForm.name}
              onChange={(event) => setFoodForm((current) => ({ ...current, name: event.currentTarget.value }))}
            />
            <div className={styles.foodFormMacros}>
              <input
                type="number"
                inputMode="numeric"
                placeholder="Prot"
                value={foodForm.proteinG}
                onChange={(event) => setFoodForm((current) => ({ ...current, proteinG: event.currentTarget.value }))}
              />
              <input
                type="number"
                inputMode="numeric"
                placeholder="Carb"
                value={foodForm.carbsG}
                onChange={(event) => setFoodForm((current) => ({ ...current, carbsG: event.currentTarget.value }))}
              />
              <input
                type="number"
                inputMode="numeric"
                placeholder="Grasa"
                value={foodForm.fatG}
                onChange={(event) => setFoodForm((current) => ({ ...current, fatG: event.currentTarget.value }))}
              />
              <button type="button" className={styles.primaryButton} onClick={handleAddCustomFood}>
                Anadir
              </button>
            </div>
            <label className={styles.favCheck}>
              <input
                type="checkbox"
                checked={saveFav}
                onChange={(event) => setSaveFav(event.currentTarget.checked)}
              />
              <span>Guardar como favorito al añadir</span>
            </label>
          </div>

          <div className={styles.foodList}>
            {todayEntries.length === 0 ? (
              <p className={styles.emptyState}>Sin comidas registradas en este dia.</p>
            ) : (
              todayEntries.map((entry) => (
                <div key={entry.id} className={styles.foodItem}>
                  <div>
                    <strong>{entry.name}</strong>
                    <small>
                      P {Math.round(entry.proteinG)} · C {Math.round(entry.carbsG)} · G{" "}
                      {Math.round(entry.fatG)} · {Math.round(entryKcal(entry))} kcal
                    </small>
                  </div>
                  <div className={styles.foodItemActions}>
                    <button
                      type="button"
                      className={styles.favSaveButton}
                      aria-label={`Guardar ${entry.name} en favoritos`}
                      title="Guardar en favoritos"
                      onClick={() => saveEntryAsFavorite(entry)}
                    >
                      ★
                    </button>
                    <button
                      type="button"
                      className={styles.removeButton}
                      onClick={() => removeFoodEntry(entry.id)}
                    >
                      Quitar
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className={styles.weekStrip}>
            <span>Media 7 dias</span>
            <strong>{avgKcal > 0 ? `${avgKcal} kcal` : "Sin datos"}</strong>
            <small>{trackedDays}/7 dias registrados</small>
          </div>
        </article>
      </section>

      <section className={styles.weekCard}>
        <div className={styles.weekHead}>
          <div>
            <p className={styles.cardEyebrow}>Tendencia</p>
            <h3>Calorías de los últimos 7 días</h3>
          </div>
          <div className={styles.adherenceRow}>
            <span className={styles.adherencePill}>Proteína {proteinDaysHit}/7 días</span>
            <span className={styles.adherencePill}>
              Media {avgKcal > 0 ? `${avgKcal} kcal` : "—"}
            </span>
          </div>
        </div>

        <div className={styles.chartWrap}>
          <svg
            viewBox="0 0 240 104"
            className={styles.kcalChart}
            role="img"
            aria-label="Calorias de los ultimos 7 dias frente al objetivo"
          >
            {(() => {
              const baseY = 86;
              const topY = 8;
              const h = baseY - topY;
              const slot = 240 / 7;
              const barWidth = 20;
              const targetY = baseY - Math.min(targetKcal / weekChartMax, 1) * h;
              return (
                <>
                  <line
                    x1={0}
                    y1={targetY}
                    x2={240}
                    y2={targetY}
                    className={styles.chartTargetLine}
                  />
                  {week.map((day, index) => {
                    const x = index * slot + (slot - barWidth) / 2;
                    const barHeight = day.kcal > 0 ? Math.max((day.kcal / weekChartMax) * h, 2) : 0;
                    const over = day.kcal > targetKcal * 1.02;
                    const fill =
                      day.kcal === 0 ? "rgba(148,163,184,0.22)" : over ? "#f87171" : "#34d399";
                    return (
                      <g key={day.key}>
                        <rect
                          x={x}
                          y={baseY - barHeight}
                          width={barWidth}
                          height={barHeight}
                          rx={3}
                          fill={fill}
                        />
                        <text x={x + barWidth / 2} y={100} className={styles.chartDayLabel}>
                          {day.label}
                        </text>
                      </g>
                    );
                  })}
                </>
              );
            })()}
          </svg>
          <p className={styles.chartLegend}>
            <span className={styles.legendDot} data-tone="ok" /> En/bajo objetivo
            <span className={styles.legendDot} data-tone="over" /> Pasado
            <span className={styles.legendTarget} /> Objetivo {Math.round(targetKcal)} kcal
          </p>
        </div>
      </section>
    </section>
  );
}
