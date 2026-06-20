import type { ActivityRecord } from "@/lib/types";

export function formatDate(value: string): string {
  return new Intl.DateTimeFormat("es-ES", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function formatDistance(meters: number | null): string {
  if (meters === null) {
    return "Sin dato";
  }

  return `${(meters / 1000).toFixed(2)} km`;
}

export function formatDuration(seconds: number | null): string {
  if (seconds === null) {
    return "Sin dato";
  }

  const totalSeconds = Math.round(seconds);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const remainingSeconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}h ${minutes.toString().padStart(2, "0")}m`;
  }

  return `${minutes}m ${remainingSeconds.toString().padStart(2, "0")}s`;
}

export function formatElevation(meters: number | null): string {
  if (meters === null) {
    return "Sin dato";
  }

  return `${Math.round(meters)} m`;
}

export function formatHeartRate(value: number | null): string {
  if (value === null) {
    return "Sin dato";
  }

  return `${Math.round(value)} ppm`;
}

export function formatPower(value: number | null): string {
  if (value === null) {
    return "Sin dato";
  }

  return `${Math.round(value)} W`;
}

export function formatSport(sport: ActivityRecord["sport"]): string {
  if (sport === "cycling") {
    return "Ciclismo";
  }

  if (sport === "running") {
    return "Running";
  }

  return "Otro";
}

export function formatSpeed(value: number | null, sport: ActivityRecord["sport"]): string {
  if (value === null || value <= 0) {
    return "Sin dato";
  }

  if (sport === "running") {
    const secondsPerKm = 1000 / value;
    const minutes = Math.floor(secondsPerKm / 60);
    const seconds = Math.round(secondsPerKm % 60);
    return `${minutes}:${seconds.toString().padStart(2, "0")} /km`;
  }

  return `${(value * 3.6).toFixed(1)} km/h`;
}

export function formatSourceFormat(format: ActivityRecord["sourceFormat"]): string {
  if (format === "strava") {
    return "Strava";
  }

  return format.toUpperCase();
}
