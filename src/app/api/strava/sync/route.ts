import { NextResponse } from "next/server";

import { syncStepHabitFromActivities } from "@/lib/db";
import { syncStravaActivities } from "@/lib/strava";

export const runtime = "nodejs";

export async function POST() {
  try {
    const result = await syncStravaActivities();
    // Marca el habito de pasos en los dias que alcanzan la distancia objetivo.
    syncStepHabitFromActivities();
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "No se pudo sincronizar con Strava.",
      },
      { status: 400 },
    );
  }
}
