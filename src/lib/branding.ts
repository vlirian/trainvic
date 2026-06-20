export type BrandSettings = {
  appName: string;
  logoUrl: string;
  brandPrimary: string;
  brandSecondary: string;
  pageBackground: string;
  watermarkOpacity: number;
};

export const BRAND_SETTINGS_STORAGE_KEY = "loveleo-brand-settings-v1";

export const DEFAULT_BRAND_SETTINGS: BrandSettings = {
  appName: "I love leo",
  logoUrl: "/loveleo.png",
  brandPrimary: "#db2777",
  brandSecondary: "#fb7185",
  pageBackground: "#120915",
  watermarkOpacity: 0.11,
};

const HEX_COLOR_PATTERN = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

function sanitizeColor(value: unknown, fallback: string): string {
  if (typeof value !== "string") {
    return fallback;
  }
  const trimmed = value.trim();
  return HEX_COLOR_PATTERN.test(trimmed) ? trimmed : fallback;
}

function sanitizeLogo(value: unknown, fallback: string): string {
  if (typeof value !== "string") {
    return fallback;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : fallback;
}

function sanitizeOpacity(value: unknown, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return fallback;
  }
  return Math.min(Math.max(value, 0.04), 0.35);
}

export function normalizeBrandSettings(value: Partial<BrandSettings> | null | undefined): BrandSettings {
  return {
    appName:
      typeof value?.appName === "string" && value.appName.trim().length > 0
        ? value.appName.trim().slice(0, 40)
        : DEFAULT_BRAND_SETTINGS.appName,
    logoUrl: sanitizeLogo(value?.logoUrl, DEFAULT_BRAND_SETTINGS.logoUrl),
    brandPrimary: sanitizeColor(value?.brandPrimary, DEFAULT_BRAND_SETTINGS.brandPrimary),
    brandSecondary: sanitizeColor(value?.brandSecondary, DEFAULT_BRAND_SETTINGS.brandSecondary),
    pageBackground: sanitizeColor(value?.pageBackground, DEFAULT_BRAND_SETTINGS.pageBackground),
    watermarkOpacity: sanitizeOpacity(value?.watermarkOpacity, DEFAULT_BRAND_SETTINGS.watermarkOpacity),
  };
}

export function parseBrandSettings(rawValue: string | null): BrandSettings {
  if (!rawValue) {
    return DEFAULT_BRAND_SETTINGS;
  }

  try {
    const parsed = JSON.parse(rawValue) as Partial<BrandSettings>;
    return normalizeBrandSettings(parsed);
  } catch {
    return DEFAULT_BRAND_SETTINGS;
  }
}
